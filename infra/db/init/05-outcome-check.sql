ALTER TABLE processed_ops
  ADD CONSTRAINT processed_ops_outcome_chk CHECK (outcome IN ('acked', 'rejected'));
