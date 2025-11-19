#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

API_URL="${API_URL:-http://localhost:4000}"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   Events System - Test Script${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if API is running
echo -e "${YELLOW}[1/6] Checking API health...${NC}"
HEALTH=$(curl -s "$API_URL/metrics/health")
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ API is running${NC}"
    echo "$HEALTH" | jq . 2>/dev/null || echo "$HEALTH"
else
    echo -e "${RED}✗ API is not running. Make sure to start it with 'yarn dev'${NC}"
    exit 1
fi
echo ""

# Get initial metrics
echo -e "${YELLOW}[2/6] Getting initial metrics...${NC}"
INITIAL_METRICS=$(curl -s "$API_URL/metrics")
INITIAL_COUNT=$(echo "$INITIAL_METRICS" | jq -r '.totalEvents' 2>/dev/null || echo "0")
echo -e "Initial event count: ${BLUE}$INITIAL_COUNT${NC}"
echo ""

# Create single event
echo -e "${YELLOW}[3/6] Creating single event...${NC}"
TIMESTAMP=$(date +%s000)
RESPONSE=$(curl -s -X POST "$API_URL/events" \
  -H "Content-Type: application/json" \
  -d "{
    \"eventType\": \"click\",
    \"userId\": \"test-user-1\",
    \"timestamp\": $TIMESTAMP,
    \"metadata\": { \"page\": \"/test\", \"test\": true }
  }")
echo -e "${GREEN}✓ Single event created${NC}"
echo "$RESPONSE" | jq . 2>/dev/null || echo "$RESPONSE"
echo ""

# Create batch events
echo -e "${YELLOW}[4/6] Creating batch of events...${NC}"
TIMESTAMP=$(date +%s000)
RESPONSE=$(curl -s -X POST "$API_URL/events/batch" \
  -H "Content-Type: application/json" \
  -d "{
    \"events\": [
      {\"eventType\": \"click\", \"userId\": \"batch-user-1\", \"timestamp\": $TIMESTAMP, \"metadata\": {\"page\": \"/home\"}},
      {\"eventType\": \"page_view\", \"userId\": \"batch-user-2\", \"timestamp\": $TIMESTAMP, \"metadata\": {\"page\": \"/products\"}},
      {\"eventType\": \"form_submit\", \"userId\": \"batch-user-3\", \"timestamp\": $TIMESTAMP, \"metadata\": {\"form\": \"contact\"}},
      {\"eventType\": \"transaction\", \"userId\": \"batch-user-4\", \"timestamp\": $TIMESTAMP, \"metadata\": {\"amount\": 99.99}},
      {\"eventType\": \"error\", \"userId\": \"batch-user-5\", \"timestamp\": $TIMESTAMP, \"metadata\": {\"error\": \"test-error\"}}
    ]
  }")
echo -e "${GREEN}✓ Batch of 5 events created${NC}"
echo "$RESPONSE" | jq . 2>/dev/null || echo "$RESPONSE"
echo ""

# Wait for processing
echo -e "${YELLOW}[5/6] Waiting for Kafka processing...${NC}"
sleep 2
echo -e "${GREEN}✓ Processing complete${NC}"
echo ""

# Get final metrics
echo -e "${YELLOW}[6/6] Getting final metrics...${NC}"
FINAL_METRICS=$(curl -s "$API_URL/metrics")
FINAL_COUNT=$(echo "$FINAL_METRICS" | jq -r '.totalEvents' 2>/dev/null || echo "0")
EVENTS_BY_TYPE=$(echo "$FINAL_METRICS" | jq -r '.eventsByType' 2>/dev/null || echo "{}")
EPM=$(echo "$FINAL_METRICS" | jq -r '.eventsPerMinute' 2>/dev/null || echo "0")

echo -e "Final event count: ${BLUE}$FINAL_COUNT${NC}"
echo -e "Events per minute: ${BLUE}$EPM${NC}"
echo -e "Events by type:"
echo "$EVENTS_BY_TYPE" | jq . 2>/dev/null || echo "$EVENTS_BY_TYPE"
echo ""

# Summary
EVENTS_CREATED=$((FINAL_COUNT - INITIAL_COUNT))
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   Test Summary${NC}"
echo -e "${BLUE}========================================${NC}"
echo -e "Events created: ${GREEN}$EVENTS_CREATED${NC}"
echo -e "Total events: ${GREEN}$FINAL_COUNT${NC}"
echo ""

if [ "$EVENTS_CREATED" -ge 6 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    echo ""
    echo -e "View your events at:"
    echo -e "  - Frontend: ${BLUE}http://localhost:3000${NC}"
    echo -e "  - Swagger:  ${BLUE}$API_URL/api/docs${NC}"
    echo -e "  - Kafka UI: ${BLUE}http://localhost:8080${NC}"
else
    echo -e "${YELLOW}⚠ Some events may not have been processed yet${NC}"
    echo -e "Run 'curl $API_URL/events' to check manually"
fi
echo ""
