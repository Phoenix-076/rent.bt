# 🧪 Quick Test Guide - New Features

## ⚡ Quick Start Testing

### Before You Start:

1. Clear browser cache (Ctrl+Shift+Delete)
2. Restart both servers if running
3. Backend: `cd server && npm start`
4. Frontend: `cd client && npm start`

---

## 🧪 Test 1: Currency Display (BTN)

**Time:** 2 minutes  
**Expected:** All prices show "BTN" instead of ₹

### Steps:

1. Open app at http://localhost:3000
2. Go to "Browse Properties"
3. ✅ **Check:** See "BTN {amount}/month" for each property
4. Click on a property
5. ✅ **Check:** Detail page shows "BTN {amount}/month"
6. (As homeowner) Go to Add Property
7. ✅ **Check:** Form label says "Rent Price (BTN)"
8. Go to Owner Dashboard (if homeowner)
9. ✅ **Check:** Properties list shows "BTN {amount}/month"

---

## 🧪 Test 2: Edit Property (Fix Blank Page)

**Time:** 5 minutes  
**Expected:** Edit property form loads and saves without blank page

### Setup:

- Login as homeowner with existing property

### Steps:

1. Go to Owner Dashboard
2. Click "Edit" on any property
3. ✅ **Check:** Form loads with existing data (not blank!)
4. Change the title to "Test Edit - [Current Time]"
5. Change rent price to "20000"
6. Click "Update Property"
7. ✅ **Check:** Shows success message
8. ✅ **Check:** Redirects to dashboard
9. ✅ **Verify:** Property title and price updated in list

### If Blank Page Appears:

- Check browser console (F12 → Console)
- Look for errors
- Verify property ID in URL is valid
- Try logging out and back in

---

## 🧪 Test 3: My Rentals Tab

**Time:** 5 minutes  
**Expected:** Tenant sees active rental in dedicated tab

### Setup:

- You need: Tenant account + approved rental application
- **If you don't have one:** Apply for a property first, then ask owner to approve

### Steps:

1. Login as tenant
2. Go to Tenant Dashboard
3. ✅ **Check:** "My Rentals" tab is FIRST/DEFAULT (appears first)
4. ✅ **Check:** See active rental property displayed
5. ✅ **Verify:** Shows:

   - Property title
   - "RENTING" green badge
   - Address
   - Monthly rent in BTN
   - Move-in date
   - Number of rooms, bathrooms, area
   - Owner name, email, phone

6. Hover over rental card
7. ✅ **Check:** Card highlights with shadow

### No Rentals Display:

- If empty: Click "Browse properties to apply"
- If not empty: Active rental should show

---

## 🧪 Test 4: Restricted Issue Reporting

**Time:** 5 minutes  
**Expected:** Only active renters can report issues; property auto-selected

### Test 4A: Without Active Rental

1. Login as tenant with NO approved applications
2. Navigate to `/report-issue` or click Report Issue from navbar
3. ✅ **Check:** See error message:
   - "You need to have an active rental to report issues"
   - "Browse Properties" button available
4. Click "Browse Properties"
5. ✅ **Check:** Navigates to property browser

### Test 4B: With Active Rental

1. Login as tenant WITH approved application
2. Go to Tenant Dashboard → My Rentals
3. Click "Report Issue" button on rental card (OR go to `/report-issue`)
4. ✅ **Check:** Form loads (NOT error message)
5. ✅ **Check:** "Select Your Property" dropdown shows your rental property
   - Format: "{Title} ({Address})"
6. ✅ **Verify:** Property is auto-selected (value is property_id)
7. Fill issue details:
   - Title: "Test Issue - Water Leak"
   - Category: "plumbing"
   - Description: "Dripping tap in bathroom"
8. Click "Submit Issue"
9. ✅ **Check:** Success message and redirect to dashboard
10. Go to dashboard → My Issues tab
11. ✅ **Verify:** Issue appears in list

### If Dropdown Empty:

- Ensure you have active rental (My Rentals tab should show it)
- Check that application is "approved" (status = approved)
- Check tenant_rentals table in database

---

## 🧪 Test 5: Full Tenant Workflow

**Time:** 15 minutes  
**Expected:** Tenant can manage rentals and report issues

### Prerequisites:

- Create/have 2 users: Homeowner & Tenant
- Homeowner creates at least 1 property

### Steps:

**Phase 1: Apply for Property**

1. Login as tenant
2. Go to Browse Properties
3. ✅ **Check:** See homeowner's property
4. Click property
5. Click "Apply for Rental"
6. ✅ **Check:** Application submitted message

**Phase 2: Approve Application (as homeowner)**

1. Logout tenant
2. Login as homeowner
3. Go to Owner Dashboard → Properties
4. Click property → "Applications"
5. See tenant's application (status: pending)
6. Click "Approve"
7. ✅ **Check:** Status changes to "approved"

**Phase 3: Check My Rentals (as tenant)**

1. Logout homeowner
2. Login as tenant
3. Go to Tenant Dashboard
4. ✅ **Check:** My Rentals tab shows rental
   - Has property title, address, rent, owner info
5. Click "Report Issue"
6. ✅ **Check:** Property auto-selected in dropdown

**Phase 4: Report Issue**

1. Fill issue form
2. Submit
3. ✅ **Check:** Redirects to dashboard
4. Go to My Issues tab
5. ✅ **Check:** Issue appears

**Phase 5: Verify Owner Sees Issue (as homeowner)**

1. Logout tenant
2. Login as homeowner
3. Go to Owner Dashboard → Properties
4. Click property → "Issues"
5. ✅ **Check:** Tenant's issue appears

---

## 🧪 Test 6: Currency Consistency

**Time:** 3 minutes  
**Expected:** BTN shows everywhere consistently

### Checklist:

- [ ] Browse page: "BTN {price}/month"
- [ ] Property detail: "BTN {price}/month"
- [ ] Add property: "Rent Price (BTN)"
- [ ] Add property: "Deposit Amount (BTN)"
- [ ] Owner dashboard: "BTN {price}/month"
- [ ] Tenant dashboard: "BTN {price}/month"
- [ ] My Rentals card: "Rent: BTN {price}/month"
- [ ] Edit property: "Rent Price (BTN)"

---

## 🛠️ Troubleshooting

### Issue: Blank Edit Page

**Solution:**

- Clear cache (Ctrl+Shift+Delete)
- Check browser console (F12)
- Verify you own the property
- Try logout + login

### Issue: My Rentals Empty

**Solution:**

- Approve an application as homeowner
- Refresh page
- Check database: `SELECT * FROM tenant_rentals;`

### Issue: Can't Report Issue (Error Message)

**Solution:**

- Get an approved application first
- Go to My Rentals tab to verify rental shows
- Check property appears in dropdown
- If still empty, verify database has active rental

### Issue: Edit Property Shows Error

**Solution:**

- Verify you're property owner
- Check property exists (not deleted)
- Try different property
- Check console for error details

### Issue: Wrong Currency Symbol

**Solution:**

- Hard refresh: Ctrl+Shift+R (or Cmd+Shift+R on Mac)
- Clear browser cache
- Restart frontend: `npm start` in client folder

---

## 📊 Testing Summary Sheet

| Feature                     | Test Passed | Notes                       |
| --------------------------- | ----------- | --------------------------- |
| BTN shows in browse         | [ ]         | All prices show BTN         |
| BTN shows in dashboard      | [ ]         | Owner and tenant dashboards |
| BTN shows in forms          | [ ]         | Add/Edit property labels    |
| Edit property loads         | [ ]         | Form pre-filled, not blank  |
| Edit property saves         | [ ]         | Changes persist             |
| My Rentals tab shows        | [ ]         | First tab by default        |
| My Rentals displays         | [ ]         | All rental info shown       |
| Issue restrict (no rental)  | [ ]         | Error message shows         |
| Issue restrict (has rental) | [ ]         | Property dropdown shows     |
| Issue restrict (selection)  | [ ]         | Property auto-selected      |
| Report issue works          | [ ]         | Issue created successfully  |
| Responsive design           | [ ]         | Mobile/tablet view works    |

---

## 💡 Pro Tips

1. **Test as tenant AND homeowner** - Different features visible to each role
2. **Check browser console** - F12 → Console tab for any errors
3. **Verify in database** - Can query tables to confirm data is correct:

   ```sql
   -- Check active rentals
   SELECT * FROM tenant_rentals WHERE status = 'active';

   -- Check issues
   SELECT * FROM issues ORDER BY created_at DESC LIMIT 5;

   -- Check applications
   SELECT * FROM rental_applications WHERE status = 'approved';
   ```

4. **Test on mobile** - F12 → Toggle device toolbar (Ctrl+Shift+M)
5. **Hard refresh** - Ctrl+Shift+R clears cache and reloads

---

## 📝 Testing Notes

Write any issues found here:

```
Issue 1:
- Where: [page/feature]
- What happened: [description]
- Expected: [what should happen]
- Steps to reproduce: [numbered steps]
- Browser: [Chrome/Firefox/Safari]
- Screenshot: [if possible]

Issue 2:
- ...
```

---

## ✅ Sign-Off

When all tests pass, mark as complete:

- Date Tested: ******\_\_\_******
- Tester Name: ******\_\_\_******
- All Tests Passed: [ ] YES [ ] NO
- Issues Found: [ ] 0 [ ] 1-3 [ ] 4+
- Ready for Production: [ ] YES [ ] NO

---

**Need Help?**

- Check LATEST_UPDATES.md for detailed feature info
- Check VERIFICATION_CHECKLIST.md for complete change list
- Check console logs (F12) for specific errors
- Check server terminal for backend errors

Happy Testing! 🚀
