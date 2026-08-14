# Flexible Parking Pricing System

Your Yardex system now supports **flexible parking rates** - you can charge either **per hour** or **per day** based on your business needs.

## 🎯 What's New

### Pricing Flexibility
Each branch can now choose between:
- **Per Hour Pricing** - Charge based on hours parked (e.g., GHS 20/hour)
- **Per Day Pricing** - Charge based on days parked (e.g., GHS 150/day)

### Smart Calculations
The system automatically:
- Calculates charges based on your selected rate type
- Rounds up partial days when using per-day pricing
- Applies overstay charges using the same rate type
- Updates all displays to show the correct unit

## 📊 How It Works

### Per Hour Pricing (Default)
```
Example: GHS 20/hour
- 3 hours = GHS 60
- 5 hours = GHS 100
- 25 hours = GHS 500
```

### Per Day Pricing
```
Example: GHS 150/day
- 3 hours = GHS 150 (1 day)
- 12 hours = GHS 150 (1 day)
- 25 hours = GHS 300 (2 days)
- 48 hours = GHS 300 (2 days)
- 49 hours = GHS 450 (3 days - rounds up)
```

**Note:** Partial days are rounded up. If a truck stays 25 hours (1 day + 1 hour), it's charged for 2 full days.

## ⚙️ Configuration

### Setting Up Pricing

1. **Login as Super Admin or Branch Manager**
2. **Go to Settings → Pricing tab**
3. **Select your rate type:**
   - Choose "Per Hour" for hourly charging
   - Choose "Per Day" for daily charging
4. **Enter your rate amount**
5. **Click Save Changes**

### UI Location
```
Dashboard → Settings → Pricing Tab
├── Parking Rate Type (Radio buttons)
│   ├── ○ Per Hour
│   └── ○ Per Day
├── Parking Rate (GHS)
└── Lodging Rate (GHS/night)
```

## 🔄 What Gets Updated

When you change the parking rate type, the system automatically updates:

### 1. New Truck Entries
- Estimated charges calculated with new rate type
- Ticket displays correct unit (per hour/per day)

### 2. Truck Exits
- Final charges calculated with new rate type
- Overstay charges use the same rate type

### 3. Bookings
- Parking charges calculated with new rate type
- Booking confirmations show correct pricing

### 4. Overstay Detection
- Overstay charges calculated with new rate type
- Alerts show correct additional charges

### 5. Reports & Analytics
- All financial reports use correct calculations
- Revenue tracking reflects actual rate type

## 💡 Use Cases

### Use Case 1: Long-Term Parking Yard
**Scenario:** Most trucks stay 2-3 days

**Recommendation:** Use **Per Day** pricing
- Rate: GHS 150/day
- 2 days = GHS 300 (instead of GHS 960 at GHS 20/hour)
- Simpler for drivers to understand
- More competitive pricing

### Use Case 2: Short-Term Transit Hub
**Scenario:** Most trucks stay 4-8 hours

**Recommendation:** Use **Per Hour** pricing
- Rate: GHS 20/hour
- 6 hours = GHS 120
- More granular charging
- Fair for short stays

### Use Case 3: Mixed Operations
**Scenario:** Some branches do long-term, others short-term

**Solution:** Set different rate types per branch
- Branch A (Transit): Per Hour @ GHS 20/hour
- Branch B (Storage): Per Day @ GHS 150/day
- Branch C (Mixed): Per Day @ GHS 100/day

## 📝 Examples

### Example 1: Switching from Hourly to Daily

**Before (Per Hour):**
- Rate: GHS 20/hour
- Truck stays 48 hours
- Charge: 48 × GHS 20 = **GHS 960**

**After (Per Day):**
- Rate: GHS 150/day
- Truck stays 48 hours (2 days)
- Charge: 2 × GHS 150 = **GHS 300**

**Savings for customer:** GHS 660 (68% less)

### Example 2: Overstay Charges

**Per Hour Mode:**
- Expected exit: 10 hours
- Actual exit: 15 hours
- Overstay: 5 hours
- Base charge: 10 × GHS 20 = GHS 200
- Overstay charge: 5 × GHS 20 × 1.5 = GHS 150
- **Total: GHS 350**

**Per Day Mode:**
- Expected exit: 1 day
- Actual exit: 1.5 days (36 hours)
- Overstay: 1 day (rounds up)
- Base charge: 1 × GHS 150 = GHS 150
- Overstay charge: 1 × GHS 150 × 1.5 = GHS 225
- **Total: GHS 375**

## 🔧 Technical Details

### Database Changes
- Added `parkingRateType` enum field to Branch model
- Values: `PER_HOUR` (default) or `PER_DAY`
- Automatically migrated existing branches to `PER_HOUR`

### Calculation Logic
All pricing calculations now check the rate type:

```typescript
if (branch.parkingRateType === "PER_DAY") {
  const days = Math.ceil(durationHours / 24);
  charge = branch.parkingRate * days;
} else {
  charge = branch.parkingRate * durationHours;
}
```

### Updated Functions
- `calculateCharges()` - Main pricing calculation
- `createTruckEntry()` - Truck entry charges
- `exitTruck()` - Exit and overstay charges
- `flagOverstayedTrucks()` - Overstay detection
- All booking and lodging calculations

## 📋 Best Practices

### 1. Choose the Right Rate Type
- **Per Hour:** Best for stays under 12 hours
- **Per Day:** Best for stays over 12 hours
- Consider your average stay duration

### 2. Set Competitive Rates
- Research competitor pricing
- Calculate break-even points
- Consider customer expectations

### 3. Communicate Clearly
- Display rate type prominently
- Explain rounding policy for per-day pricing
- Provide examples to customers

### 4. Monitor and Adjust
- Track average stay durations
- Compare revenue under different rate types
- Adjust based on customer feedback

## 🔄 Migration Guide

### For Existing Branches

All existing branches are automatically set to **Per Hour** pricing to maintain current behavior.

To switch to Per Day pricing:

1. **Calculate equivalent daily rate:**
   ```
   Current: GHS 20/hour
   Average stay: 24 hours
   Daily equivalent: GHS 20 × 24 = GHS 480/day
   
   Competitive daily rate: GHS 150-200/day
   ```

2. **Update in Settings:**
   - Go to Settings → Pricing
   - Select "Per Day"
   - Enter new rate (e.g., GHS 150)
   - Save changes

3. **Communicate to customers:**
   - Update signage
   - Notify regular customers
   - Update website/booking portal

### Testing Recommendations

Before switching rate types in production:

1. **Test with sample calculations:**
   - Create test truck entries
   - Verify charges are correct
   - Check overstay calculations

2. **Review reports:**
   - Check that revenue tracking is accurate
   - Verify payment records
   - Test receipt generation

3. **Train staff:**
   - Explain new pricing to gate officers
   - Update customer service scripts
   - Prepare for customer questions

## 🆘 Troubleshooting

### Issue: Charges seem incorrect
**Solution:** Check the rate type setting
- Go to Settings → Pricing
- Verify "Per Hour" or "Per Day" is selected correctly
- Ensure rate amount is correct

### Issue: Want different rates for different truck types
**Solution:** Use pricing rules (future feature)
- Currently, all trucks use the same rate
- Contact support for custom pricing rules

### Issue: Need to change rate type mid-day
**Solution:** Changes apply to new entries only
- Existing active trucks keep their original rate type
- New entries use the updated rate type
- Exit charges use the rate type from entry time

## 📊 Reporting

All reports automatically reflect the correct rate type:

- **Revenue Reports:** Show actual charges based on rate type
- **Occupancy Reports:** Display average stay duration
- **Payment Reports:** Include rate type in transaction details
- **Financial Summaries:** Accurate totals regardless of rate type

## 🔐 Permissions

**Who can change rate types:**
- ✅ Super Admin (all branches)
- ✅ Branch Manager (their branch only)
- ❌ Gate Officer (view only)
- ❌ Accountant (view only)

## 📞 Support

For questions or issues:
- Check this documentation first
- Review the examples section
- Test in a non-production environment
- Contact your system administrator

## 🎯 Summary

The flexible pricing system gives you complete control over how you charge for parking:

- ✅ Choose per-hour or per-day pricing per branch
- ✅ Automatic calculations throughout the system
- ✅ Easy to switch between rate types
- ✅ Clear display of rate units
- ✅ Accurate overstay charges
- ✅ Comprehensive reporting

This flexibility allows you to adapt your pricing strategy to your business needs and remain competitive in your market.
