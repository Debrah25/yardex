# Truck Ticketing Payment Collection Guide

Complete guide for collecting payments on truck entries using Paystack.

## 🎯 Payment Flow Overview

### **How Truck Payments Work:**

```
1. Truck Entry (No Payment)
   ↓
2. Truck Parks (Charge Calculated)
   ↓
3. Payment Collection (Paystack)
   ↓
4. Truck Exit (Payment Verified)
```

### **Payment Timing:**

- **Entry:** No payment required - truck enters yard
- **During Stay:** Payment can be collected anytime
- **Exit:** Payment MUST be complete before exit

## 💳 Payment Collection Methods

### **Current Configuration: Paystack Only**

Based on your feature flag settings:
- ✅ **Paystack** - Online card payments
- ❌ **Mobile Money** - Disabled
- ❌ **Cash** - Disabled

## 📋 Step-by-Step Payment Process

### **Step 1: Truck Entry**

1. Gate officer creates truck entry
2. System calculates estimated charge based on:
   - Expected duration
   - Branch parking rate
   - Rate type (per hour or per day)
3. Ticket issued with:
   - `totalCharge`: Estimated amount
   - `paidAmount`: GHS 0.00
   - `status`: ACTIVE

### **Step 2: Payment Collection**

**From Trucks Table:**

1. Navigate to **Dashboard → Trucks**
2. Find the truck entry (ACTIVE status)
3. Click the **💵 Payment button** (blue dollar icon)
4. Payment modal opens showing:
   - Ticket ID
   - Plate number
   - Total charge
   - Paid amount
   - Balance due

**Payment Process:**

1. Click **"Pay GHS X.XX"** button
2. System initiates Paystack payment
3. Driver redirected to Paystack checkout
4. Driver enters card details
5. Paystack processes payment
6. Webhook updates payment status
7. Truck entry `paidAmount` updated

### **Step 3: Truck Exit**

1. Gate officer clicks **Exit button** (logout icon)
2. System calculates final charges:
   - Base charge
   - Overstay charges (if applicable)
   - Total charge
3. System checks payment status:
   - ✅ **Fully Paid:** Exit allowed
   - ❌ **Unpaid Balance:** Exit blocked with error

**Exit Blocked Example:**
```
Error: Payment required: GHS 150.00 outstanding
```

## 🖥️ User Interface

### **Trucks Table Columns:**

| Column | Description |
|--------|-------------|
| Ticket | Ticket ID (first 12 chars) |
| Plate | Plate number |
| Driver | Driver name |
| Company | Company name |
| Entry | Entry date/time |
| Expected Exit | Expected exit date/time |
| Charge | Total charge amount |
| Status | ACTIVE / OVERSTAYED / EXITED |
| Actions | View / Pay / Exit buttons |

### **Action Buttons:**

- 👁️ **View** - View truck entry details
- 💵 **Pay** - Collect payment (shows only if unpaid)
- 🚪 **Exit** - Process truck exit (shows only if not exited)

### **Payment Button Visibility:**

The payment button (💵) only appears when:
- ✅ Truck status is ACTIVE or OVERSTAYED
- ✅ Balance due > GHS 0.00
- ❌ Hidden if fully paid
- ❌ Hidden if already exited

## 💰 Payment Scenarios

### **Scenario 1: Full Payment Before Exit**

```
Entry:
- Total Charge: GHS 150.00
- Paid Amount: GHS 0.00
- Balance: GHS 150.00

Payment Collected:
- Paid Amount: GHS 150.00
- Balance: GHS 0.00

Exit:
- Status: ✅ Allowed
- Final Charge: GHS 150.00
```

### **Scenario 2: Overstay with Additional Charges**

```
Entry:
- Expected Duration: 24 hours
- Total Charge: GHS 150.00 (per day rate)
- Paid Amount: GHS 0.00

Payment Collected:
- Paid Amount: GHS 150.00
- Balance: GHS 0.00

Overstay:
- Actual Duration: 36 hours (2 days)
- Overstay: 12 hours (1 day rounded up)
- Overstay Charge: GHS 150 × 1.5 = GHS 225
- New Total: GHS 375.00
- Balance: GHS 225.00

Exit Attempt:
- Status: ❌ Blocked
- Message: "Payment required: GHS 225.00 outstanding"

Additional Payment:
- Paid Amount: GHS 225.00
- Total Paid: GHS 375.00
- Balance: GHS 0.00

Exit:
- Status: ✅ Allowed
```

### **Scenario 3: Partial Payment**

```
Entry:
- Total Charge: GHS 200.00
- Paid Amount: GHS 0.00

First Payment:
- Paid Amount: GHS 100.00
- Balance: GHS 100.00

Exit Attempt:
- Status: ❌ Blocked
- Message: "Payment required: GHS 100.00 outstanding"

Second Payment:
- Paid Amount: GHS 100.00
- Total Paid: GHS 200.00
- Balance: GHS 0.00

Exit:
- Status: ✅ Allowed
```

## 🔧 Technical Implementation

### **Payment Modal Component**

Location: `components/client/truck-payment-modal.tsx`

**Features:**
- Displays truck and payment details
- Shows balance due calculation
- Initiates Paystack payment
- Handles payment errors
- Redirects to Paystack checkout

### **Trucks Table Component**

Location: `components/client/trucks-table.tsx`

**Updates:**
- Added payment button for unpaid entries
- Integrated payment modal
- Shows payment status
- Refreshes on payment completion

### **Payment Actions**

Location: `lib/actions/paystack.ts`

**Function:** `initiatePaystackPayment()`

**Parameters:**
```typescript
{
  branchId: string;
  amount: number;
  email: string;
  truckEntryId: string;
  metadata: {
    ticketId: string;
    plateNumber: string;
    driverPhone: string;
  };
}
```

**Returns:**
```typescript
{
  success: boolean;
  data?: {
    authorizationUrl: string;
    reference: string;
  };
  error?: string;
}
```

### **Payment Webhook**

Location: `app/api/webhooks/paystack/route.ts`

**Process:**
1. Receives payment confirmation from Paystack
2. Verifies payment signature
3. Updates payment record status
4. Updates truck entry `paidAmount`
5. Sends receipt notification

### **Database Updates**

When payment is successful:

```sql
-- Update payment record
UPDATE payment 
SET status = 'COMPLETED', 
    paid_at = NOW() 
WHERE reference = 'PAY-XXX';

-- Update truck entry
UPDATE truck_entry 
SET paid_amount = paid_amount + amount 
WHERE id = 'truck-entry-id';
```

## 📊 Payment Tracking

### **Payment Status:**

- **PENDING** - Payment initiated, awaiting confirmation
- **COMPLETED** - Payment successful
- **FAILED** - Payment failed

### **Truck Entry Fields:**

- `totalCharge` - Total amount due
- `paidAmount` - Amount paid so far
- `balanceDue` - Calculated: totalCharge - paidAmount

### **Payment Record Fields:**

- `reference` - Unique payment reference
- `amount` - Payment amount
- `method` - PAYSTACK
- `status` - Payment status
- `truckEntryId` - Linked truck entry
- `receiptNumber` - Receipt number
- `transactionId` - Paystack transaction ID

## 🔍 Monitoring Payments

### **View Payment History:**

1. Go to **Dashboard → Payments**
2. Filter by:
   - Date range
   - Payment method (Paystack)
   - Status
   - Truck ticket ID

### **Check Truck Payment Status:**

1. Go to **Dashboard → Trucks**
2. Click **View** (👁️) on truck entry
3. See payment details:
   - Total charge
   - Paid amount
   - Balance due
   - Payment history

### **Reports:**

- **Revenue Reports** - Track payment collections
- **Unpaid Entries** - Find trucks with outstanding balances
- **Payment Methods** - Breakdown by payment type

## ⚠️ Important Notes

### **Exit Blocking:**

- System **automatically blocks** exit if balance due > GHS 0.00
- Grace period: 30 minutes for overstay charges
- No manual override - payment must be collected

### **Overstay Charges:**

- Calculated automatically when truck overstays
- Uses same rate type as original charge
- Multiplied by overstay multiplier (default: 1.5x)
- Added to total charge
- Must be paid before exit

### **Payment Security:**

- All payments processed through Paystack
- PCI-DSS compliant
- Secure card handling
- Webhook signature verification
- No card details stored locally

### **Receipt Generation:**

- Automatic receipt on successful payment
- Sent via WhatsApp (if enabled)
- Receipt number format: `RCP-XXXXXXXX`
- Includes: amount, method, date, ticket ID

## 🚀 Quick Start Guide

### **For Gate Officers:**

1. **Create truck entry** when truck arrives
2. **Collect payment** anytime during stay:
   - Click payment button (💵)
   - Driver completes Paystack checkout
   - Wait for confirmation
3. **Process exit** when truck leaves:
   - Click exit button (🚪)
   - System verifies payment
   - Exit approved if fully paid

### **For Drivers:**

1. **Enter yard** - Get ticket from gate officer
2. **Pay online** - Complete Paystack payment via card
3. **Exit yard** - Show paid ticket to gate officer

### **For Managers:**

1. **Monitor payments** - Check payment dashboard
2. **Review reports** - Track revenue and collections
3. **Handle disputes** - Check payment history

## 🆘 Troubleshooting

### **Issue: Payment button not showing**

**Possible Causes:**
- Truck already fully paid
- Truck already exited
- Balance due is GHS 0.00

**Solution:** Check truck entry details to verify payment status

### **Issue: Exit blocked despite payment**

**Possible Causes:**
- Payment still pending
- Webhook not received
- Overstay charges added

**Solution:**
1. Check payment status in Paystack dashboard
2. Verify webhook is configured
3. Check for overstay charges
4. Manual payment verification if needed

### **Issue: Paystack redirect fails**

**Possible Causes:**
- Invalid Paystack API keys
- Network connectivity
- Browser blocking popup

**Solution:**
1. Verify Paystack keys in `.env`
2. Check internet connection
3. Allow popups in browser
4. Try different browser

### **Issue: Overstay charges unexpected**

**Possible Causes:**
- Truck stayed longer than expected
- Grace period (30 min) exceeded
- Rate type changed

**Solution:**
1. Check actual vs expected exit time
2. Explain overstay policy to driver
3. Collect additional payment
4. Update expected exit if needed

## 📞 Support

For technical issues:
- Check Paystack dashboard for payment status
- Review webhook logs
- Check payment records in database
- Contact system administrator

For payment disputes:
- Review payment history
- Check receipt numbers
- Verify transaction IDs
- Contact Paystack support if needed

## 🎯 Best Practices

1. **Collect payment early** - Don't wait until exit
2. **Verify payment status** - Check before allowing exit
3. **Monitor overstays** - Collect additional charges promptly
4. **Keep records** - Save receipt numbers
5. **Train staff** - Ensure gate officers understand process
6. **Test regularly** - Use Paystack test mode for training
7. **Update rates** - Keep parking rates current
8. **Communicate clearly** - Explain charges to drivers

## 📝 Summary

The truck ticketing payment system:

- ✅ Collects payments via Paystack
- ✅ Blocks exit if unpaid
- ✅ Handles overstay charges
- ✅ Tracks payment history
- ✅ Generates receipts
- ✅ Integrates with webhooks
- ✅ Supports flexible pricing (per hour/per day)

Payment collection is **mandatory before exit** to ensure revenue collection and proper yard management.
