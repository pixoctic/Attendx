# AttendX - Student Attendance Portal

A modern React Native/Expo mobile application for student attendance management with real-time features powered by Supabase.

## 🚀 Features

- **Multi-role Support**: Student, Teacher, and Admin dashboards
- **Real-time Attendance**: QR code scanning for quick check-ins
- **Course Management**: View and manage courses
- **Chat System**: In-app messaging between students and teachers
- **Secure Authentication**: Supabase Auth with secure token storage
- **Cross-platform**: Works on iOS, Android, and Web

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

| Tool | Version | Installation |
|------|---------|--------------|
| **Node.js** | ≥ 18.0.0 | [Download](https://nodejs.org/) |
| **npm** | ≥ 9.0.0 | Comes with Node.js |
| **Git** | Latest | [Download](https://git-scm.com/) |
| **Expo CLI** | Latest | `npm install -g expo-cli` |
| **EAS CLI** (optional) | Latest | `npm install -g eas-cli` |

### For Mobile Development

| Platform | Requirements |
|----------|--------------|
| **iOS** | macOS + Xcode 15+ (for simulator) |
| **Android** | Android Studio + Emulator or physical device |
| **Physical Device** | Expo Go app from App Store / Play Store |

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd attendx
```

### 2. Install Dependencies

```bash
# Using npm (recommended)
npm install

# Or using bun (if you have bun.lock)
bun install
```

> **Note**: This project uses Expo's managed workflow. Always use `npx expo install <package>` instead of `npm install <package>` to ensure SDK-compatible versions.

### 3. Environment Configuration

Create a `.env` file in the project root (copy from example):

```bash
cp .env.example .env
```

Update `.env` with your Supabase credentials:

```env
# Supabase Configuration
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

> **Important**: The current `lib/supabase.ts` has hardcoded credentials for development. For production, move these to environment variables and use `expo-constants` or `process.env` to access them.

### 4. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Settings → API** to get your Project URL and anon key
3. Enable **Email/Password** authentication in **Authentication → Providers**
4. Run the database migrations (see [Database Schema](#database-schema) below)

## ▶️ Running the App

### Development Server

```bash
# Start Expo dev server
npm start
# or
npx expo start
```

This opens the Expo DevTools in your browser. From there you can:
- Press **`a`** to open on Android emulator
- Press **`i`** to open on iOS simulator (macOS only)
- Press **`w`** to open in web browser
- Scan QR code with **Expo Go** app on physical device

### Platform-Specific Commands

```bash
# Android
npm run android
# or
npx expo run:android

# iOS (macOS only)
npm run ios
# or
npx expo run:ios

# Web
npm run web
# or
npx expo start --web
```

### Development Build (Required for Native Modules)

After adding libraries with native code (like `expo-camera`, `expo-sqlite`):

```bash
# Local development build
npx expo run:android
npx expo run:ios

# Cloud build with EAS
eas build --profile development
```

## 📁 Project Structure

```
attendx/
├── app/                    # Expo Router screens (file-based routing)
│   ├── _layout.tsx         # Root layout with Stack navigator
│   ├── index.tsx           # Entry point / landing screen
│   ├── admin/              # Admin dashboard screens
│   ├── student/            # Student screens
│   │   ├── home.tsx        # Student dashboard
│   │   ├── courses.tsx     # Course list
│   │   ├── attendance.tsx  # Attendance history
│   │   ├── scanner.tsx     # QR code scanner
│   │   └── chat.tsx        # Chat interface
│   └── teacher/            # Teacher screens
├── lib/
│   └── supabase.ts         # Supabase client configuration
├── assets/                 # Images, icons, fonts
├── components/             # Reusable UI components (to be created)
├── .expo/                  # Expo local config (gitignored)
├── android/                # Generated Android project (CNG)
├── node_modules/           # Dependencies (gitignored)
├── package.json
├── package-lock.json
├── tsconfig.json
├── app.json                # Expo config
└── README.md               # This file
```

## 🗄️ Database Schema

Run these SQL commands in your Supabase SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  role TEXT CHECK (role IN ('student', 'teacher', 'admin')) NOT NULL,
  full_name TEXT,
  email TEXT UNIQUE NOT NULL,
  student_id TEXT UNIQUE,
  teacher_id TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Courses
CREATE TABLE public.courses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  teacher_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enrollments
CREATE TABLE public.enrollments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES public.profiles(id),
  course_id UUID REFERENCES public.courses(id),
  enrolled_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, course_id)
);

-- Attendance Sessions
CREATE TABLE public.attendance_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  course_id UUID REFERENCES public.courses(id),
  teacher_id UUID REFERENCES public.profiles(id),
  qr_code TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attendance Records
CREATE TABLE public.attendance_records (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id UUID REFERENCES public.attendance_sessions(id),
  student_id UUID REFERENCES public.profiles(id),
  status TEXT CHECK (status IN ('present', 'late', 'absent')) DEFAULT 'present',
  marked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, student_id)
);

-- Messages/Chat
CREATE TABLE public.messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sender_id UUID REFERENCES public.profiles(id),
  recipient_id UUID REFERENCES public.profiles(id),
  course_id UUID REFERENCES public.courses(id),
  content TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security (RLS) Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Example policies (customize as needed)
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Students can view enrolled courses" ON public.courses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.course_id = courses.id AND e.student_id = auth.uid()
    )
  );
```

## 📦 Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start Expo dev server |
| `npm run android` | Run on Android emulator/device |
| `npm run ios` | Run on iOS simulator (macOS) |
| `npm run web` | Run in web browser |
| `npx expo lint` | Lint code with Expo config |
| `npx tsc --noEmit` | Type-check TypeScript |
| `npx expo-doctor` | Diagnose dependency issues |
| `npx expo install --fix` | Fix incompatible package versions |

## 🔧 Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| `npm install` fails | Delete `node_modules` and `package-lock.json`, then run `npm install` again |
| Metro bundler issues | Run `npx expo start -c` to clear cache |
| Supabase auth not working | Verify URL and anon key in `.env`, check RLS policies |
| Camera/QR scanner not working | Requires development build: `npx expo run:android` or `npx expo run:ios` |
| TypeScript errors | Run `npx tsc --noEmit` to see full errors |

### Reset Everything

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
npx expo start -c
```

## 📱 Building for Production

### EAS Build (Recommended)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login
eas login

# Configure project
eas build:configure

# Build for production
eas build --platform all --profile production
```

### Local Build

```bash
# Android (generates .aab for Play Store)
npx expo run:android --variant release

# iOS (requires Xcode, generates .ipa)
npx expo run:ios --configuration Release
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Code Style

- Run `npx expo lint` before committing
- Run `npx tsc --noEmit` to check types
- Follow existing code patterns in the codebase

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙋 Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Expo Docs**: [docs.expo.dev](https://docs.expo.dev)
- **Supabase Docs**: [supabase.com/docs](https://supabase.com/docs)
- **React Native Docs**: [reactnative.dev](https://reactnative.dev)

---

**Built with ❤️ using Expo, React Native, and Supabase**