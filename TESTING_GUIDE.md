# Rent Management Application - Testing Guide

## Project Overview

A full-stack rental management application built with:

- **Backend**: Express.js (Node.js) on port 5000
- **Frontend**: React on port 3000
- **Database**: MySQL (rent_management)
- **Authentication**: JWT + bcryptjs

## Current Features Implemented

### User Management

- [x] User Registration (Tenant & Houseowner)
- [x] User Login with JWT authentication
- [x] Role-based access control
- [x] User authentication persistence (localStorage)

### Property Management

- [x] Add Property (Houseowners only)
- [x] View All Properties (Public browsing)
- [x] Property Filters (city, type, price range)
- [x] Property Details View
- [x] Edit Property (In progress)
- [x] Delete Property
- [x] Amenities selection

### Tenant Features

- [x] Browse Properties
- [x] Apply for Rental
- [x] View Applications Status
- [x] Report Issues
- [x] View Issues & Comments
- [x] Tenant Dashboard

### Houseowner Features

- [x] Create Properties
- [x] Manage Properties
- [x] View Applications
- [x] Approve/Reject Applications
- [x] View Active Tenants
- [x] Owner Dashboard

## Recent Bug Fixes

1. **Authentication Persistence** - Fixed localStorage sync
2. **Missing AddProperty Route** - Created component and route
3. **Missing Routes** - Added PropertyDetail, PropertyApplications, ReportIssue routes

## Setup Instructions

### Backend Setup

```powershell
# Navigate to server directory
cd server

# Install dependencies
npm install

# Create .env file (already exists with credentials):
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=P@rjeet2002
# PORT=5000

# Setup database (interactive)
npm run setup-db

# Start server
npm start
# Server runs on http://localhost:5000
```

### Frontend Setup

```powershell
# Navigate to client directory
cd client

# Install dependencies
npm install

# Start development server
npm start
# App opens at http://localhost:3000
```

## Testing Workflow

### Test 1: User Registration & Login

**User Type**: Houseowner
**Steps**:

1. Go to home page
2. Click "Register" or navigate to `/register`
3. Fill form:
   - Name: "Test Owner"
   - Email: "owner@test.com"
   - Phone: "9999999999"
   - Password: "test123"
   - Role: "Houseowner"
4. Click Register
5. Should redirect to login
6. Click Login at navbar or navigate to `/login`
7. Enter email and password
8. Should redirect to home page (now logged in)
9. Refresh page - user should still be logged in (check localStorage)

**Expected Results**:

- ✅ Registration successful
- ✅ Login successful
- ✅ User data persists on page refresh
- ✅ Token is stored in localStorage

---

### Test 2: Add Property (Houseowner)

**Prerequisites**: Logged in as houseowner
**Steps**:

1. Click "Add Property" in navbar OR
2. Navigate to `/add-property`
3. Fill property form:
   - Title: "Modern 2BHK Apartment"
   - Description: "Beautiful apartment near metro"
   - Type: "Apartment"
   - Address: "123 Main Street"
   - City: "New Delhi"
   - State: "Delhi"
   - Rooms: "2"
   - Bathrooms: "1"
   - Size: "800"
   - Rent: "25000"
   - Deposit: "50000"
   - Amenities: Select "WiFi", "AC", "Parking"
4. Click "Create Property"

**Expected Results**:

- ✅ Form submits successfully
- ✅ Redirected to owner dashboard
- ✅ New property appears in properties list
- ✅ No blank pages or logouts

---

### Test 3: Browse Properties (Public)

**Steps**:

1. Logout OR open in incognito window
2. Click "Browse Properties" in navbar OR
3. Navigate to `/browse-properties`
4. View all available properties
5. Try filters:
   - Enter city name
   - Select property type
   - Enter price range
   - Click Search
6. Click "View Details" on any property card

**Expected Results**:

- ✅ Properties display correctly
- ✅ Filters work as expected
- ✅ Property detail page loads
- ✅ Can see all property information
- ✅ "Apply for Rental" button visible for tenants

---

### Test 4: Tenant Application

**Prerequisites**:

- Logged in as tenant (or register new tenant account)
- Property exists in system
  **Steps**:

1. Navigate to `/browse-properties`
2. Find a property
3. Click "View Details"
4. Click "📝 Apply for Rental"
5. Confirm application

**Expected Results**:

- ✅ Application submitted successfully
- ✅ Redirected to tenant dashboard
- ✅ Application appears in "My Applications" tab
- ✅ Status shows as "pending"

---

### Test 5: Review Applications (Houseowner)

**Prerequisites**:

- Logged in as houseowner
- Property has applications
  **Steps**:

1. Go to owner dashboard or click dashboard link in navbar
2. Click "Applications" button on property
3. View list of applicants
4. For pending applications, click "Approve" or "Reject"
5. Status should update

**Expected Results**:

- ✅ Applications list loads
- ✅ Can see applicant details
- ✅ Status updates after approve/reject
- ✅ Buttons disappear for processed applications

---

### Test 6: Report Issue (Tenant)

**Prerequisites**: Logged in as tenant
**Steps**:

1. Go to tenant dashboard
2. Click "+ Report Issue" button OR
3. Navigate to `/report-issue`
4. Fill form:
   - Title: "Leaky tap in bathroom"
   - Category: "Plumbing"
   - Property ID: (find from application)
   - Description: "Detailed description of issue"
5. Click "Submit Issue"

**Expected Results**:

- ✅ Form validates
- ✅ Issue submitted successfully
- ✅ Redirected to tenant dashboard
- ✅ Issue appears in "My Issues" tab
- ✅ Status shows as "open"

---

### Test 7: Dashboard Navigation

**Owner Dashboard**:

1. Click "Owner Dashboard" in navbar
2. Verify two tabs: "My Properties" and "Active Tenants"
3. Check property list displays correctly
4. Verify action buttons work

**Tenant Dashboard**:

1. Click "Tenant Dashboard" in navbar
2. Verify two tabs: "My Applications" and "My Issues"
3. Check application history displays
4. Check reported issues display

**Expected Results**:

- ✅ Correct role-based dashboard displays
- ✅ All data loads properly
- ✅ Tabs switch correctly
- ✅ No errors in console

---

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile

### Properties

- `GET /api/properties` - Get all properties
- `GET /api/properties/:id` - Get property details
- `POST /api/properties` - Create property
- `PUT /api/properties/:id` - Update property
- `DELETE /api/properties/:id` - Delete property
- `GET /api/properties/owner/my-properties` - Get user's properties

### Tenants/Applications

- `POST /api/tenants/apply` - Apply for property
- `GET /api/tenants/my-applications` - Get user's applications
- `GET /api/tenants/applications/:propertyId` - Get property applications
- `PUT /api/tenants/applications/:appId/status` - Update application status
- `GET /api/tenants/active-tenants` - Get active tenants

### Issues

- `POST /api/issues` - Create issue
- `GET /api/issues/my-issues` - Get user's issues
- `PUT /api/issues/:issueId/status` - Update issue status
- `POST /api/issues/:issueId/comments` - Add comment
- `GET /api/issues/:issueId/comments` - Get comments

---

## Frontend Routes

- `/` - Home page
- `/login` - Login page
- `/register` - Registration page
- `/browse-properties` - Property browser
- `/property/:id` - Property details
- `/add-property` - Create property (houseowner only)
- `/property-applications/:propertyId` - View applications (houseowner only)
- `/report-issue` - Report issue form (tenant only)
- `/owner-dashboard` - Owner dashboard (houseowner only)
- `/tenant-dashboard` - Tenant dashboard (tenant only)

---

## Common Issues & Solutions

### Issue: Blank page after login

**Cause**: Missing authentication state recovery
**Solution**: Check localStorage for 'user' and 'token' keys
**Status**: ✅ FIXED in AuthContext

### Issue: npm install failures

**Cause**: OneDrive permission issues
**Solution**: Run with `--legacy-peer-deps` or move to non-OneDrive location
**Status**: ✅ Documented workaround available

### Issue: 404 on property detail page

**Cause**: Route not defined
**Solution**: Routes added to App.js
**Status**: ✅ FIXED in latest update

### Issue: Property form doesn't submit

**Cause**: Validation errors
**Solution**: Check all required fields are filled
**Status**: ✅ Error messages display

---

## Debugging Tips

### Check Browser Console

1. Open DevTools (F12)
2. Go to Console tab
3. Look for errors or warnings
4. Check Network tab for failed API calls

### Check Redux DevTools (if using)

- Not currently used, using Context API instead

### Check localStorage

1. Open DevTools
2. Go to Application > Storage > Local Storage
3. Look for 'user' and 'token' keys
4. Should contain user data and JWT token

### Check Server Logs

1. Terminal running `npm start` in server directory
2. Should see request logs
3. Look for error messages

### Database Checks

```mysql
-- Check if tables exist
SHOW TABLES;

-- Check users
SELECT id, name, email, role FROM users;

-- Check properties
SELECT id, title, property_type, rent_price FROM properties;

-- Check applications
SELECT id, property_id, status FROM rental_applications;
```

---

## Performance Notes

- Frontend loads instantly (React SPA)
- Property browsing may slow down with 1000+ properties
- Database queries optimized with indexes
- JWT token valid for 24 hours

## Next Steps to Complete

1. **Edit Property Page** - Create `/edit-property/:id` component
2. **Issue Details Page** - Create `/issue/:id` component with comments
3. **Profile Edit** - Allow users to edit profile
4. **Image Upload** - Add property images
5. **Payment Integration** - For deposits
6. **Email Notifications** - For new applications/issues
7. **Ratings & Reviews** - For properties and users
8. **Advanced Search** - Sorting, favorites, saved searches

---

## Success Criteria

The application is working correctly when:

- ✅ Users can register and login
- ✅ Houseowners can create and manage properties
- ✅ Tenants can browse and apply for properties
- ✅ Applications can be reviewed and approved/rejected
- ✅ Tenants can report issues
- ✅ Authentication persists on page refresh
- ✅ No 404 errors on valid routes
- ✅ All forms validate properly
- ✅ API returns correct data
- ✅ No console errors

---

## Contact & Support

For issues or questions:

1. Check browser console for error messages
2. Check server terminal for logs
3. Verify database connection
4. Check API endpoints with Postman/Insomnia
5. Review recent changes in code

Generated: 2024
Application: Rent Management System
Version: 1.0 Beta
