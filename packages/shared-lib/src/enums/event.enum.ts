export enum EventType {
  CLICK = 'click',
  PAGE_VIEW = 'page_view',
  FORM_SUBMIT = 'form_submit',
  TRANSACTION = 'transaction',
  ERROR = 'error',
  CUSTOM = 'custom',
}

export enum EventStatus {
  PENDING = 'pending',
  PROCESSED = 'processed',
  FAILED = 'failed',
}
