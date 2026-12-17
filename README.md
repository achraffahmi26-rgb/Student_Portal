# 🎓 Student Portal - EMSI Clone

A professional academic management portal built with the PERN stack (MySQL instead of PostgreSQL) that mimics the EMSI student portal functionality.

## 🛠️ Tech Stack

**Backend:**
- Node.js & Express.js
- MySQL with Sequelize ORM
- JWT Authentication with HttpOnly Cookies
- CORS for frontend-backend communication

**Frontend:**
- React.js with Vite
- Tailwind CSS for styling
- React Router for navigation
- Lucide React for icons
- Axios for API calls

## 📋 Features

- **Authentication**: Secure login system with JWT tokens
- **Dashboard**: Overview of grades, absences, and schedule
- **Grades Management**: View student grades with averages
- **Attendance Tracking**: Monitor student absences
- **Schedule Management**: View weekly class schedule
- **Role-based Access**: Student and Professor roles

## 🚀 Setup Instructions

### Prerequisites
1. **XAMPP** - Make sure MySQL is running (green status)
2. **Node.js** (v16 or higher)
3. **npm** or **yarn**

### Database Setup

1. **Start XAMPP MySQL**
   - Open XAMPP Control Panel
   - Start Apache and MySQL services
   - Make sure both are green

2. **Create Database**
   - Open `http://localhost/phpmyadmin` in your browser
   - Click "New" in the left sidebar
   - Create a database named: `student_portal`
   - Click "Create"

### Backend Setup

1. **Navigate to backend folder**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run database seed**
   ```bash
   npm run seed
   ```

4. **Start backend server**
   ```bash
   npm run dev
   ```

   The backend will run on `http://localhost:3000`

### Frontend Setup

1. **Navigate to frontend folder** (in a new terminal)
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start frontend server**
   ```bash
   npm run dev
   ```

   The frontend will run on `http://localhost:5173`

## 🔑 Test Accounts

After running the seed script, you can use these accounts:

**Student Account:**
- Email: `student@emsi.ma`
- Password: `student123`

**Professor Account:**
- Email: `professor@emsi.ma`
- Password: `professor123`

## 📁 Project Structure

```
Student_Portal/
├── backend/
│   ├── config/
│   │   └── database.js          # MySQL connection
│   ├── controllers/
│   │   ├── authController.js    # Login/Logout logic
│   │   ├── gradeController.js   # Grades management
│   │   ├── attendanceController.js # Attendance tracking
│   │   └── scheduleController.js # Schedule management
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   └── roleCheck.js         # Role-based access
│   ├── models/
│   │   ├── User.js              # User model
│   │   ├── Module.js            # Module model
│   │   ├── Grade.js             # Grade model
│   │   ├── Absence.js           # Absence model
│   │   └── Schedule.js          # Schedule model
│   ├── routes/
│   │   ├── auth.js              # Authentication routes
│   │   ├── grades.js            # Grades routes
│   │   ├── attendance.js        # Attendance routes
│   │   └── schedule.js          # Schedule routes
│   ├── scripts/
│   │   └── seed.js              # Database seeding
│   ├── .env                     # Environment variables
│   ├── index.js                 # Main server file
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx         # Login page
│   │   │   └── Dashboard.jsx    # Main dashboard
│   │   ├── App.jsx              # Main App component
│   │   └── index.css            # Tailwind styles
│   ├── tailwind.config.js       # Tailwind configuration
│   └── package.json
└── README.md
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Grades
- `GET /api/grades/my-grades` - Get student grades
- `GET /api/grades` - Get all grades (professor only)
- `POST /api/grades` - Add/update grade (professor only)

### Attendance
- `GET /api/attendance/my-absences` - Get student absences
- `GET /api/attendance` - Get all absences (professor only)
- `POST /api/attendance` - Add absence (professor only)

### Schedule
- `GET /api/schedule` - Get schedule
- `POST /api/schedule` - Add schedule (professor only)

## 🎨 Design System

- **Primary Color**: `#003366` (EMSI Blue)
- **Background**: `#f8fafc` (Light gray)
- **Text**: `#1e293b` (Dark gray)
- **Font**: Inter (system-ui fallback)

## 🐛 Troubleshooting

### Common Issues

1. **"Failed to fetch" Error**
   - Make sure backend is running on port 3000
   - Check that CORS is properly configured
   - Verify API endpoints are correct

2. **Database Connection Error**
   - Ensure XAMPP MySQL is running
   - Verify database name is `student_portal`
   - Check .env file credentials

3. **Tailwind CSS Not Working**
   - Make sure Tailwind directives are in index.css
   - Restart the frontend dev server
   - Check tailwind.config.js content

4. **Login Not Working**
   - Run the seed script to create test users
   - Check that passwords match exactly
   - Verify JWT secret is set in .env

## 🚀 Development

To add new features:

1. **Backend**: Create new controllers and routes
2. **Frontend**: Add new pages and update routing
3. **Database**: Update models and run migrations

## 📝 License

This project is for educational purposes only.
