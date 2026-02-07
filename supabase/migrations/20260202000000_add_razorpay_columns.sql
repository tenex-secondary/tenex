-- Migration: Update subscriptions table for Razorpay
-- Rename PayPal columns to Razorpay

-- Add new Razorpay columns if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'razorpay_subscription_id') THEN
    ALTER TABLE subscriptions ADD COLUMN razorpay_subscription_id text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'razorpay_customer_id') THEN
    ALTER TABLE subscriptions ADD COLUMN razorpay_customer_id text;
  END IF;
END $$;

-- Optionally migrate data from PayPal columns (if you have existing PayPal subscriptions to preserve)
-- UPDATE subscriptions 
-- SET razorpay_subscription_id = paypal_subscription_id,
--     razorpay_customer_id = paypal_customer_id
-- WHERE paypal_subscription_id IS NOT NULL;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_subscriptions_razorpay_subscription_id ON subscriptions(razorpay_subscription_id);
