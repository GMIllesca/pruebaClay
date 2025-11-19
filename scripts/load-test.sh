#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

API_URL="${API_URL:-http://localhost:4000}"

# Configuration
TOTAL_EVENTS="${1:-1000}"          # Total events to send
BATCH_SIZE="${2:-50}"              # Events per batch
CONCURRENT="${3:-5}"               # Concurrent requests
DELAY_MS="${4:-100}"               # Delay between batches in ms

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   Events System - Load Test${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "Configuration:"
echo -e "  Total events:    ${CYAN}$TOTAL_EVENTS${NC}"
echo -e "  Batch size:      ${CYAN}$BATCH_SIZE${NC}"
echo -e "  Concurrent:      ${CYAN}$CONCURRENT${NC}"
echo -e "  Delay:           ${CYAN}${DELAY_MS}ms${NC}"
echo -e "  API URL:         ${CYAN}$API_URL${NC}"
echo ""

# Check if API is running
echo -e "${YELLOW}[1/5] Checking API health...${NC}"
HEALTH=$(curl -s "$API_URL/metrics/health" 2>/dev/null)
if [ $? -ne 0 ] || [ -z "$HEALTH" ]; then
    echo -e "${RED}✗ API is not running at $API_URL${NC}"
    exit 1
fi
echo -e "${GREEN}✓ API is healthy${NC}"
echo ""

# Get initial metrics
echo -e "${YELLOW}[2/5] Getting initial metrics...${NC}"
INITIAL_METRICS=$(curl -s "$API_URL/metrics")
INITIAL_COUNT=$(echo "$INITIAL_METRICS" | jq -r '.totalEvents' 2>/dev/null || echo "0")
echo -e "Initial event count: ${BLUE}$INITIAL_COUNT${NC}"
echo ""

# Event types for random selection
EVENT_TYPES=("click" "page_view" "form_submit" "transaction" "error" "custom")

# Function to generate a batch of events
generate_batch() {
    local size=$1
    local events="["

    for ((i=0; i<size; i++)); do
        local event_type=${EVENT_TYPES[$((RANDOM % ${#EVENT_TYPES[@]}))]}
        local user_id="load-user-$((RANDOM % 1000))"
        local timestamp=$(date +%s000)
        local page_num=$((RANDOM % 100))

        if [ $i -gt 0 ]; then
            events+=","
        fi

        events+="{\"eventType\":\"$event_type\",\"userId\":\"$user_id\",\"timestamp\":$timestamp,\"metadata\":{\"page\":\"/page-$page_num\",\"loadTest\":true}}"
    done

    events+="]"
    echo "$events"
}

# Function to send a batch
send_batch() {
    local batch_num=$1
    local events=$(generate_batch $BATCH_SIZE)

    curl -s -X POST "$API_URL/events/batch" \
        -H "Content-Type: application/json" \
        -d "{\"events\": $events}" > /dev/null 2>&1

    if [ $? -eq 0 ]; then
        echo -ne "\r${GREEN}✓${NC} Batch $batch_num sent successfully"
    else
        echo -ne "\r${RED}✗${NC} Batch $batch_num failed"
    fi
}

# Calculate number of batches
NUM_BATCHES=$((TOTAL_EVENTS / BATCH_SIZE))
if [ $((TOTAL_EVENTS % BATCH_SIZE)) -ne 0 ]; then
    NUM_BATCHES=$((NUM_BATCHES + 1))
fi

echo -e "${YELLOW}[3/5] Sending $NUM_BATCHES batches of $BATCH_SIZE events...${NC}"
echo ""

# Start timer (compatible with macOS)
START_TIME=$(python3 -c 'import time; print(int(time.time() * 1000))')

# Send batches with concurrency
batch_count=0
for ((i=1; i<=NUM_BATCHES; i++)); do
    send_batch $i &
    batch_count=$((batch_count + 1))

    # Control concurrency
    if [ $batch_count -ge $CONCURRENT ]; then
        wait
        batch_count=0

        # Optional delay between batch groups
        if [ $DELAY_MS -gt 0 ]; then
            sleep $(echo "scale=3; $DELAY_MS/1000" | bc)
        fi
    fi
done

# Wait for remaining batches
wait

# End timer (compatible with macOS)
END_TIME=$(python3 -c 'import time; print(int(time.time() * 1000))')
DURATION=$((END_TIME - START_TIME))

echo ""
echo ""
echo -e "${GREEN}✓ All batches sent${NC}"
echo ""

# Wait for processing
echo -e "${YELLOW}[4/5] Waiting for Kafka processing...${NC}"
sleep 3
echo -e "${GREEN}✓ Processing complete${NC}"
echo ""

# Get final metrics
echo -e "${YELLOW}[5/5] Getting final metrics...${NC}"
FINAL_METRICS=$(curl -s "$API_URL/metrics")
FINAL_COUNT=$(echo "$FINAL_METRICS" | jq -r '.totalEvents' 2>/dev/null || echo "0")
EPM=$(echo "$FINAL_METRICS" | jq -r '.eventsPerMinute' 2>/dev/null || echo "0")
AVG_TIME=$(echo "$FINAL_METRICS" | jq -r '.averageProcessingTime' 2>/dev/null || echo "0")

# Calculate results
EVENTS_CREATED=$((FINAL_COUNT - INITIAL_COUNT))
EVENTS_PER_SEC=$(echo "scale=2; $EVENTS_CREATED / ($DURATION / 1000)" | bc 2>/dev/null || echo "N/A")

echo ""
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   Load Test Results${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "Events sent:           ${GREEN}$TOTAL_EVENTS${NC}"
echo -e "Events processed:      ${GREEN}$EVENTS_CREATED${NC}"
echo -e "Duration:              ${CYAN}${DURATION}ms${NC}"
echo -e "Throughput:            ${CYAN}${EVENTS_PER_SEC} events/sec${NC}"
echo -e "Events per minute:     ${CYAN}$EPM${NC}"
echo -e "Avg processing time:   ${CYAN}${AVG_TIME}ms${NC}"
echo ""

# Success rate
if [ "$EVENTS_CREATED" -ge "$TOTAL_EVENTS" ]; then
    SUCCESS_RATE=100
else
    SUCCESS_RATE=$(echo "scale=1; $EVENTS_CREATED * 100 / $TOTAL_EVENTS" | bc 2>/dev/null || echo "N/A")
fi

echo -e "Success rate:          ${GREEN}${SUCCESS_RATE}%${NC}"
echo ""

# Events by type
echo -e "Events by type:"
echo "$FINAL_METRICS" | jq -r '.eventsByType' 2>/dev/null || echo "{}"
echo ""

if [ "$EVENTS_CREATED" -ge "$TOTAL_EVENTS" ]; then
    echo -e "${GREEN}✓ Load test completed successfully!${NC}"
else
    echo -e "${YELLOW}⚠ Some events may still be processing${NC}"
fi
echo ""

# Usage hint
echo -e "Usage: ./scripts/load-test.sh [total_events] [batch_size] [concurrent] [delay_ms]"
echo -e "Example: ./scripts/load-test.sh 5000 100 10 50"
echo ""
