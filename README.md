# Student Platform Project

A comprehensive student platform built with React, TypeScript, and Supabase, designed to help university students connect, collaborate, and excel in their academic journey.

## 🚀 Features

### ✅ Currently Available
- **User Authentication** - Secure login/register with email verification
- **User Profiles** - Comprehensive student profiles with skills and interests
- **Faculty Review System** - Rate and review faculty members
- **GPA Calculator** - Calculate semester and cumulative GPA
- **Programming Notes** - Access programming tutorials and notes
- **Admin Dashboard** - Complete admin management system
- **Profile Verification** - Admin verification for student profiles
- **Responsive Design** - Works on desktop, tablet, and mobile

### 🔄 Coming Soon
- **Team Management** - Form teams, find teammates, and collaborate on projects
- **Enhanced Collaboration Tools** - Real-time chat and project management
- **Academic Calendar Integration** - Sync with university calendar
- **Study Groups** - Create and join study groups

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Real-time)
- **Build Tool**: Vite
- **Animations**: Framer Motion
- **Icons**: Lucide React, React Icons
- **Styling**: Tailwind CSS with custom design system

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/student-platform.git
   cd student-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

## 🗄️ Database Setup

The project uses Supabase as the backend. You'll need to set up the following tables:

- `profiles` - User profiles and information
- `faculty` - Faculty member information
- `faculty_reviews` - Student reviews of faculty
- `notifications` - System notifications
- `feedback` - User feedback

See `supabase/migrations/` for database schema.

## 🎯 Usage

### For Students
1. **Register** with your university email
2. **Complete your profile** with skills, interests, and academic info
3. **Get verified** by an admin
4. **Explore faculty reviews** to help with course selection
5. **Use the GPA calculator** to track academic performance
6. **Access programming notes** for coding help

### For Admins
1. **Access admin dashboard** with admin credentials
2. **Manage users** - verify profiles, manage accounts
3. **Review feedback** from students
4. **Manage faculty** information and reviews
5. **Send notifications** to users

## 🚧 Disabled Features

### Team Management
The team management system is currently disabled for this public release but will be available in future updates. This feature will include:

- Team formation and management
- Skill-based teammate matching
- Project collaboration tools
- Team communication features

To check the current status or toggle this feature, use the provided scripts:
```bash
# Windows PowerShell
.\scripts\toggle-team-feature.ps1 disable

# Linux/Mac
./scripts/toggle-team-feature.sh disable
```

## 🔧 Configuration

### Theme Customization
The app supports custom theming through CSS variables. Modify the color scheme in `src/index.css`:

```css
:root {
  --bg-primary: #ffffff;
  --bg-secondary: #f8fafc;
  --text-primary: #1f2937;
  --accent: #6366f1;
  /* ... more variables */
}
```

### Environment Variables
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

## 📱 Responsive Design

The application is fully responsive and optimized for:
- Desktop (1024px+)
- Tablet (768px - 1023px)
- Mobile (320px - 767px)

## 🧪 Testing

```bash
# Run tests
npm run test

# Run tests with coverage
npm run test:coverage

# Run linting
npm run lint

# Type checking
npm run type-check
```

## 🏗️ Building for Production

```bash
# Build the application
npm run build

# Preview the build
npm run preview
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Use semantic commit messages
- Ensure responsive design
- Add proper error handling
- Write meaningful tests

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/yourusername/student-platform/issues) page
2. Create a new issue with detailed information
3. Contact the development team

## 🚀 Deployment

The application can be deployed to various platforms:

### Vercel (Recommended)
```bash
npm run build
vercel --prod
```

### Netlify
```bash
npm run build
# Deploy the dist/ folder
```

### Self-hosted
```bash
npm run build
# Serve the dist/ folder with any static file server
```

## 📊 Roadmap

- [ ] Complete team management system
- [ ] Real-time chat and notifications
- [ ] Mobile app (React Native)
- [ ] Integration with university systems
- [ ] Advanced analytics dashboard
- [ ] AI-powered study recommendations

## 🏆 Contributors

Thanks to all contributors who have helped build this platform!

---

**Note**: This project is actively maintained and developed. The team management feature is temporarily disabled but will be available in future releases.
