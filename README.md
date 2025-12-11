# RentHub - Rental Management Application

A full-stack web application for managing property rentals with separate portals for house owners and tenants.

## Features

### For Tenants

- Browse available properties with filters (city, type, price range)
- Apply for rental properties
- Track application status
- Report maintenance issues
- View issue status and owner responses

### For House Owners

- Post rooms, apartments, flats, or houses for rent
- Manage property listings
- View and approve/reject tenant applications
- Manage active tenants
- Handle tenant maintenance issues
- Resolve reported issues

## Tech Stack

### Backend

- **Framework**: Express.js (Node.js)
- **Database**: MySQL
- **Authentication**: JWT (JSON Web Tokens)
- **Password Encryption**: bcryptjs
- **Validation**: express-validator

### Frontend

- **Framework**: React 18
- **Routing**: React Router v6
- **HTTP Client**: Fetch API
- **State Management**: React Context API
- **Styling**: CSS

## Project Structure

```
Rent.bt/
├── server/
│   ├── config/
│   │   ├── database.js
│   │   └── schema.sql
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── propertyController.js
│   │   ├── tenantController.js
│   │   └── issueController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── properties.js
│   │   ├── tenants.js
│   │   └── issues.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
└── client/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.js
    │   │   └── Navbar.css
    │   ├── context/
    │   │   └── AuthContext.js
    │   ├── pages/
    │   │   ├── HomePage.js
    │   │   ├── HomePage.css
    │   │   ├── Login.js
    │   │   ├── Register.js
    │   │   ├── Auth.css
    │   │   ├── PropertyBrowser.js
    │   │   ├── PropertyBrowser.css
    │   │   ├── OwnerDashboard.js
    │   │   ├── OwnerDashboard.css
    │   │   ├── TenantDashboard.js
    │   │   └── TenantDashboard.css
    │   ├── services/
    │   │   └── api.js
    │   ├── App.js
    │   ├── App.css
    │   ├── index.js
    │   └── index.css
    ├── public/
    │   └── index.html
    └── package.json
```

## Database Schema

### Users

- Stores user information with roles (tenant/houseowner)

### Properties

- Property listings created by house owners
- Includes property details, amenities, availability status

### Rental Applications

- Tenant applications for properties
- Status tracking (pending/approved/rejected)

### Tenant Rentals

- Active rental agreements
- Tracks move-in/move-out dates

### Issues

- Maintenance issues reported by tenants
- Priority levels and status tracking

### Issue Comments

- Communication between tenants and owners regarding issues

## Setup Instructions

### Backend Setup

1. Install dependencies:

```bash
cd server
npm install
```

2. Create MySQL database:

```bash
mysql -u root -p < config/schema.sql
```

3. Create `.env` file:

```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=rent_management
JWT_SECRET=your_secret_key_here
```

4. Start server:

```bash
npm run dev  # for development with nodemon
npm start   # for production
```

### Frontend Setup

1. Install dependencies:

```bash
cd client
npm install
```

2. Start development server:

```bash
npm start
```

The app will open at http://localhost:3000

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Properties

- `POST /api/properties` - Create property (Owner only)
- `GET /api/properties` - Get all available properties
- `GET /api/properties/owner/my-properties` - Get owner's properties
- `GET /api/properties/:id` - Get property details
- `PUT /api/properties/:id` - Update property (Owner only)
- `DELETE /api/properties/:id` - Delete property (Owner only)

### Tenants & Applications

- `POST /api/tenants/apply` - Apply for property (Tenant only)
- `GET /api/tenants/my-applications` - Get tenant's applications
- `GET /api/tenants/applications/:property_id` - Get property applications (Owner only)
- `PUT /api/tenants/applications/:id/status` - Update application status
- `GET /api/tenants/active-tenants` - Get active tenants (Owner only)

### Issues

- `POST /api/issues` - Create maintenance issue (Tenant only)
- `GET /api/issues/my-issues` - Get tenant's issues
- `GET /api/issues/property/:property_id` - Get property issues (Owner only)
- `PUT /api/issues/:id/status` - Update issue status
- `POST /api/issues/:id/comments` - Add comment to issue
- `GET /api/issues/:id/comments` - Get issue comments

## Future Enhancements

- Property image uploads
- Advanced search and filters
- Payment integration
- Email notifications
- Rating and review system
- Lease agreement generation
- Document upload for applications
- Video tours for properties
- Messaging system between tenants and owners
