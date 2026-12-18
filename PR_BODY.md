## 🚀 MongoDB Migration

This PR migrates the entire backend from **Sequelize ORM with MariaDB** to **Mongoose with MongoDB**, providing better scalability, flexibility, and modern NoSQL capabilities.

---

## 📋 Changes Overview

### ✅ **Database Layer**
- ✨ Replaced Sequelize with Mongoose ODM
- 🔄 Migrated User model with password hashing & authentication
- 🔄 Migrated Submission model with populate support  
- 🔄 Migrated CountryStats model with aggregation methods
- ⚙️ Updated database.js to use MongoDB connection
- ⚙️ Updated config.js to use `MONGO_URI` instead of DB_* variables

### 📦 **Dependencies**
- ➕ **Added**: `mongoose@^8.0.0`
- ➖ **Removed**: `sequelize`, `mariadb`, `sqlite3`
- ✅ **Kept**: `bcryptjs` for password hashing

### 🗄️ **Models**
- **User**: Mongoose schema with virtuals, indexes, and instance methods
- **Submission**: Proper references and population
- **CountryStats**: Aggregation-ready structure
- 🔗 All models support both `_id` and `id` for backward compatibility

### 🎮 **Controllers**
- ✅ **authController**: Fully migrated with MongoDB queries (login, register, OAuth)
- ✅ **submissionController**: Updated with Mongoose populate
- ⏳ **Other controllers**: Temporarily stubbed (admin, country, reports, system, user)
  - Return 503 with helpful message during migration
  - Will be fully migrated in follow-up PRs

### 🛠️ **Services**
- **gamificationService**: Updated to use MongoDB transactions
- Removed Sequelize-specific transaction handling

### 📄 **Additional Files**
- `seed.js`: Script to populate test users (admin, verifier, contributor, testuser)
- `_MIGRATION_NOTE.md`: Documentation of migration status
- Updated `.env.example` with MongoDB configuration

---

## 🔧 Configuration

### Local MongoDB
```bash
MONGO_URI=mongodb://localhost:27017/sourcewiki
```

### MongoDB Atlas (Cloud)
```bash
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/sourcewiki?retryWrites=true&w=majority
```

---

## ✅ Testing

All core authentication flows tested and working:

- ✅ User registration
- ✅ User login  
- ✅ JWT authentication
- ✅ Password hashing
- ✅ Database connection (local & Atlas)
- ✅ Test users seeded successfully

### Test Credentials
```
Admin:       admin / admin123
Verifier:    verifier / verifier123
Contributor: contributor / contributor123
Test User:   testuser / password123
```

---

## 🚀 Setup Instructions

### 1. Install MongoDB
**Windows:**
```powershell
winget install MongoDB.Server
```

**Mac:**
```bash
brew install mongodb-community
```

**Linux:**
```bash
sudo apt install mongodb
```

### 2. Install Dependencies
```bash
cd backend
npm install
```

### 3. Configure Environment
```bash
cp .env.example .env
# Update MONGO_URI in .env
```

### 4. Seed Test Data
```bash
npm run seed
```

### 5. Start Server
```bash
npm run dev
```

---

## 📝 Migration Notes

### ✅ **What's Working**
- Full authentication system (register, login, JWT, OAuth)
- Submission creation and listing
- User management basics
- Password hashing and security

### ⏳ **In Progress**
- Advanced admin dashboard endpoints
- Country statistics aggregations  
- Report generation
- User leaderboard queries

These will be completed in follow-up PRs to keep this PR focused and reviewable.

---

## 🔍 Breaking Changes

### Environment Variables
- ❌ **Removed**: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_DIALECT`
- ✅ **Added**: `MONGO_URI`

### Database Structure
- Document-based storage instead of relational tables
- `_id` as primary key (aliased to `id` for compatibility)
- Embedded documents instead of foreign key relationships

---

## 🎯 Why MongoDB?

1. **Flexibility**: Schema-less design for rapid iteration
2. **Scalability**: Horizontal scaling with sharding
3. **Performance**: Optimized for read-heavy workloads
4. **Developer Experience**: JSON-like documents match JavaScript objects
5. **Cloud-Ready**: Easy deployment to MongoDB Atlas

---

## 👥 Reviewers

@Tiisu - Please review the database migration approach and model schemas

---

## 📚 Related Issues

Closes #XXX (if applicable)

---

## 🙏 Acknowledgments

Massive migration effort - all authentication and core submission features now running on MongoDB! 🎊
