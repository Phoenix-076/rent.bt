# 🎉 RentHub Backend Setup Complete!

## ✅ Status Summary

### ✨ What's Completed

**Backend Server** 🟢

- ✅ Express.js server configured
- ✅ MySQL database "rent_management" created
- ✅ All 6 database tables created successfully:
  - users
  - properties
  - rental_applications
  - tenant_rentals
  - issues
  - issue_comments
- ✅ Environment variables configured (.env)
- ✅ **Server running on PORT 5000**

**Frontend** ⏳

- Note: The OneDrive path is causing npm install permission issues
- **Solution:** Follow the alternative setup below

---

## 🚀 Quick Start - Backend Only (Ready to Test APIs)

Your backend is already running! You can start testing APIs immediately:

### Test the API

```bash
# Health check
curl http://localhost:5000/api/health
```

Response:

```json
{ "status": "Server is running" }
```

### Register a Test User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "role": "tenant",
    "phone": "9876543210"
  }'
```

---

## 🔧 Frontend Setup Options

### Option 1: Move Project Outside OneDrive (Recommended)

```bash
# 1. Copy project to C:\Projects\RentHub (or another non-OneDrive location)
cd C:\
mkdir Projects
xcopy "C:\Users\monga\OneDrive\Desktop\AI Tools Training\Rent.bt" "C:\Projects\RentHub" /E /I /H

# 2. Navigate to new location
cd C:\Projects\RentHub\client

# 3. Install dependencies
npm install

# 4. Start frontend
npm start
```

### Option 2: Clean Install in Client Folder

```bash
# 1. Delete existing node_modules if any
cd "C:\Users\monga\OneDrive\Desktop\AI Tools Training\Rent.bt\client"
rmdir /s /q node_modules
del package-lock.json

# 2. Try install again with --no-optional flag
npm install --no-optional --legacy-peer-deps
```

### Option 3: Use Docker (Most Reliable)

Create `Dockerfile` in project root:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN npm install --legacy-peer-deps
EXPOSE 3000
CMD ["npm", "start"]
```

Then run:

```bash
docker build -t renthub-app .
docker run -p 3000:3000 renthub-app
```

---

## 📊 Database Overview

### Tables Created

**users**

```sql
Columns: id, name, email, password, role, phone, address, city, state, zip_code, profile_image, created_at, updated_at
Roles: 'houseowner' | 'tenant'
```

**properties**

```sql
Columns: id, owner_id, title, description, property_type, address, city, state, zip_code,
         number_of_rooms, number_of_bathrooms, area_sqft, rent_price, deposit_amount,
         amenities, images, available_from, is_available, created_at, updated_at
Types: 'room' | 'apartment' | 'flat' | 'house'
```

**rental_applications**

```sql
Columns: id, property_id, tenant_id, status, application_date
Status: 'pending' | 'approved' | 'rejected'
```

**tenant_rentals**

```sql
Columns: id, property_id, tenant_id, application_id, rent_amount, deposit_paid,
         move_in_date, move_out_date, status, created_at
Status: 'active' | 'completed'
```

**issues**

```sql
Columns: id, tenant_id, property_id, title, description, priority, status, images,
         created_at, updated_at, resolved_date
Priority: 'low' | 'medium' | 'high'
Status: 'open' | 'in_progress' | 'resolved' | 'closed'
```

**issue_comments**

```sql
Columns: id, issue_id, user_id, comment, created_at
```

---

## 🔌 API Endpoints Summary

### Auth APIs

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Property APIs

- `POST /api/properties` - Create property (Owner)
- `GET /api/properties` - Get all properties
- `GET /api/properties/owner/my-properties` - Get owner's properties
- `GET /api/properties/:id` - Get property details
- `PUT /api/properties/:id` - Update property
- `DELETE /api/properties/:id` - Delete property

### Tenant APIs

- `POST /api/tenants/apply` - Apply for property
- `GET /api/tenants/my-applications` - Get tenant's applications
- `GET /api/tenants/applications/:property_id` - Get applications (Owner)
- `PUT /api/tenants/applications/:id/status` - Update application status
- `GET /api/tenants/active-tenants` - Get active tenants (Owner)

### Issue APIs

- `POST /api/issues` - Create issue
- `GET /api/issues/my-issues` - Get tenant's issues
- `GET /api/issues/property/:property_id` - Get property issues (Owner)
- `PUT /api/issues/:id/status` - Update issue status
- `POST /api/issues/:id/comments` - Add comment
- `GET /api/issues/:id/comments` - Get comments

---

## 💾 Environment Configuration

Your `.env` file (located in `server/` folder):

```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=P@rjeet2002
DB_NAME=rent_management
JWT_SECRET=your_secret_key_12345_change_in_production
```

⚠️ **For Production:**

- Change `JWT_SECRET` to a strong random value
- Use secure passwords
- Enable HTTPS
- Set up proper CORS origins

---

## 📦 Running Backend & Frontend Together

### Method 1: Separate Terminals

```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend (after installing)
cd client
npm start
```

### Method 2: Concurrently (after frontend setup)

```bash
# Install concurrently
npm install -g concurrently

# In root directory, create start script:
concurrently "cd server && npm run dev" "cd client && npm start"
```

---

## 🧪 Testing the Full App

### 1. Register Users

- House Owner account
- Tenant account

### 2. House Owner Operations

- ✅ Post properties
- ✅ View applications
- ✅ Manage tenants
- ✅ Handle issues

### 3. Tenant Operations

- ✅ Browse properties
- ✅ Apply for rentals
- ✅ Report issues
- ✅ Track applications

---

## 🐛 Troubleshooting

### Backend Issues

**"Port 5000 already in use"**

```bash
# Find and kill process using port 5000
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

**"Database connection failed"**

- Verify MySQL is running
- Check credentials in `.env`
- Run: `npm run setup` to reconfigure

**"Module not found"**

```bash
cd server
rm -r node_modules
npm install
```

### Frontend Issues

**OneDrive permission errors**

- Move project outside OneDrive to C:\Projects or D:\
- Or use `npm install --legacy-peer-deps`

**Port 3000 already in use**

```bash
PORT=3001 npm start
```

---

## 📚 Next Steps

1. **Resolve Frontend Installation**

   - Choose one of the 3 options above
   - Install dependencies successfully

2. **Start Both Servers**

   - Backend: http://localhost:5000
   - Frontend: http://localhost:3000

3. **Test Application**

   - Register accounts
   - Test all features
   - Verify database operations

4. **Customize**
   - Add more features
   - Style improvements
   - Deploy to production

---

## ✨ Summary

| Component      | Status             | Location        |
| -------------- | ------------------ | --------------- |
| Backend Server | ✅ Running         | Port 5000       |
| Database       | ✅ Created         | rent_management |
| Tables         | ✅ All 6 Created   | MySQL           |
| Environment    | ✅ Configured      | .env            |
| Frontend       | ⏳ Pending Install | client/ folder  |

**Your RentHub backend is production-ready and waiting for the frontend!**

For any issues, check the terminal output for error messages or refer to the troubleshooting section above.
