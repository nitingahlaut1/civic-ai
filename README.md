# CivicAI — Community Social Issues Reporting Platform

A full-stack web application where community members can report, verify, and discuss social issues in their neighborhoods. Built with modern web technologies and a premium dark-themed UI.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38b2ac?logo=tailwindcss)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue?logo=postgresql)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)

## ✨ Features

### Public Access
- View all reported issues with filtering & search
- View issue details with map, comments, and verification counts
- Switch between grid view and map view

### Authentication
- Custom JWT-based authentication with httpOnly cookies
- Login with email OR username + password
- Bcrypt password hashing
- Password strength indicator on signup

### Issue Reporting
- Create detailed issue reports with:
  - Title, description, category
  - Interactive map location picker (Leaflet + OpenStreetMap)
  - Reverse geocoding for address
  - Image upload (via Cloudinary)
  - User tagging with @mention autocomplete

### Community Verification
- Verify issues as genuine or flag as false
- One verification per user per issue (toggleable)
- Community verification counts

### Comments
- Add/delete comments on issues
- Real-time notification to issue creator

### User Profiles
- View user's reported issues, comments, verifications
- Profile stats (issues count, comments count, verifications)

### Notifications
- In-app notification bell
- Notifications for tags, comments, verifications
- Mark all as read

## 🚀 Tech Stack

| Layer          | Technology                        |
|---------------|-----------------------------------|
| Frontend      | Next.js 16 (App Router)           |
| Language      | TypeScript                        |
| Styling       | Tailwind CSS 4                    |
| Database      | PostgreSQL (Neon)                 |
| ORM           | Prisma 7                          |
| Auth          | JWT + bcrypt                      |
| Maps          | Leaflet + OpenStreetMap           |
| Image Upload  | Cloudinary                        |
| Icons         | Lucide React                      |
| Validation    | Zod                               |
| Notifications | React Hot Toast                   |

## 📦 Setup

### Prerequisites
- Node.js 18+
- PostgreSQL database (or use [Neon](https://neon.tech) for free)
- Cloudinary account (for image uploads)

### Installation

```bash
# Clone & install
cd civic-ai
npm install

# Configure environment
# Edit .env with your database URL and other secrets

# Push database schema
npx prisma db push

# Seed demo data
npm run db:seed

# Start development server
npm run dev
```

### Environment Variables

Create `.env` in the project root:

```env
DATABASE_URL="postgresql://user:password@host/database"
JWT_SECRET="your-secret-key"
CLOUDINARY_URL="cloudinary://api_key:api_secret@cloud_name"
NEXT_PUBLIC_MAP_TILE_URL="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
```

## 📁 Project Structure

```
src/
├── app/
│   ├── api/                    # API Routes
│   │   ├── auth/               # signup, login, me, logout
│   │   ├── issues/             # CRUD + comments + verify
│   │   ├── users/              # search, profile
│   │   ├── upload/             # Image upload
│   │   └── notifications/      # Notifications
│   ├── login/                  # Login page
│   ├── signup/                 # Signup page
│   ├── issues/
│   │   ├── create/             # Create issue page
│   │   └── [id]/               # Issue detail page
│   ├── profile/
│   │   └── [username]/         # User profile page
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Feed page
│   └── globals.css             # Design system
├── components/
│   ├── AuthProvider.tsx        # Auth context
│   ├── Navbar.tsx              # Navigation
│   ├── IssueCard.tsx           # Issue card
│   ├── MapPicker.tsx           # Location picker
│   ├── MapView.tsx             # Map with markers
│   ├── CommentSection.tsx      # Comments
│   ├── VerificationButton.tsx  # Verify/Flag
│   ├── UserTagInput.tsx        # @mention input
│   ├── ImageUpload.tsx         # Drag & drop upload
│   ├── NotificationBell.tsx    # Notification dropdown
│   ├── CategoryBadge.tsx       # Category badge
│   ├── LoginPrompt.tsx         # Login modal
│   └── LoadingSkeleton.tsx     # Skeleton loaders
├── lib/
│   ├── prisma.ts               # Prisma client
│   ├── auth.ts                 # Auth utilities
│   └── cloudinary.ts           # Cloudinary SDK
├── utils/
│   ├── validators.ts           # Zod schemas
│   └── helpers.ts              # Utility functions
├── types/
│   └── index.ts                # TypeScript types
└── middleware.ts               # Auth middleware
```

## 🧪 Test Accounts

After seeding, you can login with:

| Username | Email              | Password     |
|----------|--------------------|-------------|
| rahul    | rahul@example.com  | password123 |
| priya    | priya@example.com  | password123 |
| amit     | amit@example.com   | password123 |
| sneha    | sneha@example.com  | password123 |
| vikram   | vikram@example.com | password123 |

## 📝 API Reference

### Auth
| Method | Endpoint           | Auth | Description        |
|--------|--------------------|------|--------------------|
| POST   | /api/auth/signup   | No   | Create account     |
| POST   | /api/auth/login    | No   | Login              |
| GET    | /api/auth/me       | Yes  | Get current user   |
| POST   | /api/auth/logout   | Yes  | Logout             |

### Issues
| Method | Endpoint              | Auth | Description        |
|--------|-----------------------|------|--------------------|
| GET    | /api/issues           | No   | List issues        |
| POST   | /api/issues           | Yes  | Create issue       |
| GET    | /api/issues/:id       | No   | Get issue          |
| DELETE | /api/issues/:id       | Yes  | Delete own issue   |

### Comments
| Method | Endpoint                          | Auth | Description      |
|--------|-----------------------------------|------|------------------|
| GET    | /api/issues/:id/comments          | No   | List comments    |
| POST   | /api/issues/:id/comments          | Yes  | Add comment      |
| DELETE | /api/issues/:id/comments/:cId     | Yes  | Delete comment   |

### Verification
| Method | Endpoint                 | Auth | Description      |
|--------|--------------------------|------|------------------|
| POST   | /api/issues/:id/verify   | Yes  | Verify/Flag      |

### Users
| Method | Endpoint              | Auth | Description      |
|--------|-----------------------|------|------------------|
| GET    | /api/users/search     | Yes  | Search users     |
| GET    | /api/users/:username  | No   | User profile     |

## 🔒 Security

- Password hashing with bcrypt (12 rounds)
- JWT tokens in httpOnly cookies
- Input validation with Zod
- Protected API routes
- Unique verification per user per issue
- Ownership checks for delete operations
- Edge middleware for route protection

## License

MIT
