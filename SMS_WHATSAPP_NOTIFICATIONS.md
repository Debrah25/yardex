# SMS & WhatsApp Notification System

Complete guide for configuring and using SMS (mNotify) and WhatsApp notifications with intelligent channel routing.

## 🎯 Overview

Your Yardex system now supports **flexible notification delivery** with three options:
- **WhatsApp Only** - All notifications via WhatsApp
- **SMS Only** - All notifications via mNotify SMS
- **Both Channels** - Dual delivery for maximum reliability

## 📊 How It Works

### **Intelligent Routing**

The system automatically routes notifications based on your branch's preference:

```
Notification Triggered
        ↓
Check Branch Preference
        ↓
    ┌───────┴───────┐
    ↓               ↓
WhatsApp          SMS         Both
    ↓               ↓           ↓
 Send via      Send via    Send via
 WhatsApp       mNotify    Both APIs
    ↓               ↓           ↓
Log Result    Log Result  Log Both
```

### **Notification Types**

All these notifications support channel routing:
- ✅ **Booking Confirmations**
- ✅ **Entry Confirmations**
- ✅ **Overstay Alerts**
- ✅ **Payment Receipts**
- ✅ **Expiry Reminders**

## ⚙️ Configuration

### **Step 1: Get mNotify API Credentials**

1. Sign up at [https://mnotify.com](https://mnotify.com)
2. Get your API key from dashboard
3. Register your Sender ID (e.g., "CANNALAND")
4. Purchase SMS credits

### **Step 2: Add to Environment Variables**

Add these to your `.env` file:

```env
# mNotify SMS Configuration
MNOTIFY_API_KEY=your_mnotify_api_key_here
MNOTIFY_API_URL=https://apps.mnotify.net/smsapi
SMS_SENDER_ID=CANNALAND

# WhatsApp Configuration (existing)
WASENDER_API_KEY=your_wasender_api_key_here
WASENDER_API_URL=https://api.wasenderapi.com/v1
```

### **Step 3: Configure Branch Preference**

1. Login as **Super Admin** or **Branch Manager**
2. Go to **Settings → Notifications** tab
3. Select your preferred channel:
   - ○ **WhatsApp Only**
   - ○ **SMS Only**
   - ○ **Both WhatsApp & SMS**
4. Click **Save Changes**

## 💡 Channel Options

### **Option 1: WhatsApp Only**

**Best for:**
- Branches with reliable WhatsApp connectivity
- Rich media notifications (images, formatting)
- Interactive messaging

**Pros:**
- Free messaging (after API costs)
- Rich formatting and media
- Read receipts
- Interactive conversations

**Cons:**
- Requires WhatsApp Business API
- May have delivery delays
- Requires internet connection

### **Option 2: SMS Only**

**Best for:**
- Maximum reliability
- Areas with poor internet
- Simple text notifications
- Regulatory compliance

**Pros:**
- Works without internet
- Instant delivery
- Universal compatibility
- High open rates (98%)

**Cons:**
- Costs per message
- 160 character limit
- No rich media
- No read receipts

### **Option 3: Both Channels**

**Best for:**
- Critical notifications
- Maximum reliability
- Redundancy requirements
- VIP customers

**Pros:**
- Guaranteed delivery
- Redundancy
- Best of both worlds
- Fallback option

**Cons:**
- Double the cost (SMS charges)
- Duplicate messages
- Higher API usage

## 📱 SMS Message Formats

### **Booking Confirmation**
```
CANNALAND: Booking REF-123 confirmed at Accra Branch. Check-in: 27/01/2026. Present this ref at gate.
```

### **Entry Confirmation**
```
CANNALAND: Entry confirmed. Ticket: TKT-456. Expected exit: 6:00 PM. Avoid overstay charges.
```

### **Overstay Alert**
```
CANNALAND: OVERSTAY! Ticket TKT-456 has additional charge of GHS 150.00. Exit immediately.
```

### **Payment Receipt**
```
CANNALAND: Payment of GHS 200.00 received. Receipt: RCP-789. Thank you!
```

## 🔧 Technical Implementation

### **Smart Notification Service**

Location: `lib/services/smart-notifications.ts`

**Functions:**
- `smartBookingConfirmation()` - Routes booking notifications
- `smartEntryConfirmation()` - Routes entry notifications
- `smartOverstayAlert()` - Routes overstay alerts
- `smartPaymentReceipt()` - Routes payment receipts

**Example Usage:**
```typescript
import { smartBookingConfirmation } from "@/lib/services/smart-notifications";

await smartBookingConfirmation({
  id: booking.id,
  reference: booking.reference,
  branchId: booking.branchId,
  driverName: booking.driverName,
  driverPhone: booking.driverPhone,
  branch: { name: "Accra Branch" },
  serviceType: "PARKING",
  checkInDate: new Date(),
  estimatedCost: 150.00,
});
```

### **Database Schema**

**Branch Model:**
```prisma
model Branch {
  notificationChannel NotificationChannel @default(WHATSAPP)
  // WHATSAPP | SMS | BOTH
}
```

**Notification Log:**
```prisma
model NotificationLog {
  channel NotificationChannel // Tracks which channel was used
  status  NotificationStatus  // SENT | FAILED
  externalId String?          // Message ID from provider
}
```

### **Phone Number Formatting**

**WhatsApp Format:**
```typescript
// Input: 0241234567
// Output: 233241234567
```

**SMS Format (mNotify):**
```typescript
// Input: 233241234567
// Output: 0241234567
```

## 📊 Cost Comparison

### **WhatsApp Costs**
- API subscription: ~$50-100/month
- Per message: Free (after subscription)
- **Total:** Fixed monthly cost

### **SMS Costs (mNotify)**
- No subscription fee
- Per SMS: ~GHS 0.03-0.05
- **Total:** Pay per message

### **Example Monthly Cost**

**Scenario:** 1000 notifications/month

| Channel | Cost |
|---------|------|
| WhatsApp Only | $50-100 |
| SMS Only | GHS 30-50 ($5-8) |
| Both | $55-108 |

**Recommendation:** Use WhatsApp for regular notifications, SMS for critical alerts.

## 🔄 Migration Guide

### **Switching from WhatsApp to SMS**

1. **Purchase SMS credits** from mNotify
2. **Add API keys** to `.env`
3. **Change branch setting** to "SMS Only"
4. **Test** with a sample notification
5. **Monitor** SMS balance

### **Enabling Dual Channel**

1. **Ensure both APIs configured**
2. **Purchase SMS credits**
3. **Change branch setting** to "Both"
4. **Monitor costs** and delivery rates

## 📈 Monitoring & Analytics

### **Check SMS Balance**

```typescript
import { checkSMSBalance } from "@/lib/services/sms";

const balance = await checkSMSBalance();
console.log(`SMS Credits: ${balance}`);
```

### **View Notification Logs**

1. Go to **Dashboard → Notifications** (if available)
2. Filter by:
   - Channel (WhatsApp/SMS)
   - Status (Sent/Failed)
   - Date range
   - Branch

### **Delivery Rates**

Track in `NotificationLog` table:
```sql
SELECT 
  channel,
  COUNT(*) as total,
  SUM(CASE WHEN status = 'SENT' THEN 1 ELSE 0 END) as sent,
  ROUND(100.0 * SUM(CASE WHEN status = 'SENT' THEN 1 ELSE 0 END) / COUNT(*), 2) as success_rate
FROM notification_log
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY channel;
```

## ⚠️ Important Notes

### **SMS Character Limits**

- **Standard SMS:** 160 characters
- **Unicode SMS:** 70 characters (if using special chars)
- **Long SMS:** Automatically split (costs multiply)

**Tips:**
- Keep messages concise
- Avoid special characters
- Use abbreviations where appropriate

### **Phone Number Requirements**

**Ghana Format:**
- Must start with 0 or 233
- 10 digits (with 0) or 12 digits (with 233)
- Examples: `0241234567`, `233241234567`

### **API Rate Limits**

**mNotify:**
- No strict rate limit
- Recommended: 10 messages/second
- Bulk sending supported

**WhatsApp:**
- Rate limits vary by tier
- Check your API provider limits

## 🆘 Troubleshooting

### **Issue: SMS not sending**

**Possible Causes:**
1. Invalid API key
2. Insufficient SMS credits
3. Invalid phone number format
4. Invalid sender ID

**Solution:**
```bash
# Check SMS balance
node -e "const { checkSMSBalance } = require('./lib/services/sms'); checkSMSBalance().then(console.log);"

# Test SMS
node -e "const { sendSMS } = require('./lib/services/sms'); sendSMS({ to: '0241234567', message: 'Test' }).then(console.log);"
```

### **Issue: WhatsApp not sending**

**Possible Causes:**
1. WhatsApp API down
2. Invalid API credentials
3. Phone number not on WhatsApp
4. Rate limit exceeded

**Solution:**
- Check WhatsApp API status
- Verify API credentials
- Check rate limits
- Review error logs

### **Issue: Both channels failing**

**Possible Causes:**
1. Network connectivity
2. Both APIs down
3. Invalid phone number

**Solution:**
- Check internet connection
- Verify phone number format
- Check API status pages
- Review notification logs

## 🎯 Best Practices

### **1. Choose the Right Channel**

- **WhatsApp:** Regular updates, rich content
- **SMS:** Critical alerts, payment confirmations
- **Both:** VIP customers, important transactions

### **2. Monitor Costs**

- Track SMS usage monthly
- Set up low balance alerts
- Review delivery rates
- Optimize message content

### **3. Test Regularly**

- Send test notifications weekly
- Verify both channels work
- Check message formatting
- Monitor delivery times

### **4. Optimize Messages**

- Keep SMS under 160 characters
- Use clear, concise language
- Include essential info only
- Add call-to-action

### **5. Handle Failures**

- Log all failures
- Retry failed messages
- Alert admins of issues
- Have fallback plan

## 📞 Support

### **mNotify Support**
- Website: https://mnotify.com
- Email: support@mnotify.com
- Phone: Check website

### **WhatsApp API Support**
- Check your API provider documentation
- Review API status page
- Contact provider support

## 🔐 Security

### **API Key Protection**
- Never commit API keys to git
- Use environment variables
- Rotate keys regularly
- Restrict API access by IP

### **Phone Number Privacy**
- Store phone numbers securely
- Comply with GDPR/data protection
- Allow users to opt-out
- Encrypt sensitive data

## 📝 Summary

Your notification system now supports:

- ✅ **WhatsApp notifications** via wasenderapi
- ✅ **SMS notifications** via mNotify
- ✅ **Dual channel delivery** for reliability
- ✅ **Per-branch configuration**
- ✅ **Automatic routing** based on preference
- ✅ **Comprehensive logging**
- ✅ **Cost tracking**

Configure your preferred channel in **Settings → Notifications** and start sending notifications through your chosen channel!
