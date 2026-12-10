# 🎙️ VoiceStudio – AI-Powered Text-to-Speech Application

VoiceStudio is a full-stack web application that converts written text into natural-sounding speech. It supports multilingual voices, customizable audio settings, document processing, AI-powered text enhancement, and personalized speech management.

## 🌐 Live Demo

- Frontend: https://voice-studio-sigma-three.vercel.app
- Backend: https://voicestudio-backend-ilwg.onrender.com
- GitHub: https://github.com/rajavardhankaipa3/VoiceStudio
- Demonstration: https://drive.google.com/file/d/1BvgifDYVqilszV3FI8A6u3-G9OIkJNp0/view?usp=sharing 

## 🚀 Features

### Core Features

- Text-to-speech conversion
- Multilingual voice selection
- Adjustable speech speed, pitch, and volume
- Audio playback and MP3 download
- Responsive user interface

### User Management

- User registration and login
- JWT-based authentication
- Password hashing using bcrypt
- Protected routes
- Session management

### Advanced Features

- Personalized speech history
- Favorite speech recordings
- Cloud-based audio storage
- PDF and Word document text extraction
- AI-powered grammar correction
- Text summarization
- Text rewriting
- Conversational text enhancement
- Daily usage monitoring

### Administrator Features

- Role-based access control
- Administrator dashboard
- User statistics
- User search and filtering
- User activation and deactivation
- Administrator account protection

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Text-to-Speech | Microsoft Edge TTS |
| Artificial Intelligence | Groq API |
| Cloud Storage | Cloudinary |
| Document Processing | pdf-parse, Mammoth, Multer |
| API Testing | Postman |
| Version Control | Git, GitHub |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

## 🏗️ System Architecture

User → React Frontend → Express REST API → MongoDB Atlas

The backend integrates with Microsoft Edge TTS for speech generation, Groq for AI text enhancement, and Cloudinary for audio storage.

## 📊 Daily Usage Limits

| Feature | Limit |
|---|---|
| Speech generation | 50 requests per day |
| AI enhancement | 20 requests per day |
| Document extraction | 10 requests per day |
| Characters per speech | 500 characters |
| Document upload size | 5 MB |

## 🔒 Security Features

- JWT authentication
- Secure password hashing
- Role-based authorization
- Protected audio access
- API rate limiting
- Input validation
- CORS configuration
- Helmet security middleware
- Environment-based credential management

## 📸 Application Screenshots

### 1. User Dashboard

![Dashboard](screenshots/01-live-dashboard.png)

### 2. Speech Generation

![Speech Generation](screenshots/02-live-speech-generation.png)

### 3. Speech History

![Speech History](screenshots/03-live-history.png)

### 4. Favorites

![Favorites](screenshots/04-live-favorites.png)

### 5. Document Upload

![Document Upload](screenshots/05-live-document-upload.png)

### 6. AI Text Enhancement

![AI Enhancement](screenshots/06-live-ai-enhancement.png)

## 📦 Local Installation

### Prerequisites

- Node.js
- npm
- Git
- MongoDB Atlas account
- Cloudinary account
- Groq API key

### Clone the Repository

    git clone https://github.com/rajavardhankaipa3/VoiceStudio.git
    cd VoiceStudio

### Backend Setup

    cd server
    npm ci

Create a `.env` file using `.env.example` as a reference.

Configure the following environment variables:

    PORT=5000
    NODE_ENV=development
    CLIENT_URL=http://localhost:5173
    MONGODB_URI=your_mongodb_connection_string
    JWT_SECRET=your_secure_jwt_secret
    JWT_EXPIRES_IN=1d
    GROQ_API_KEY=your_groq_api_key
    GROQ_MODEL=openai/gpt-oss-20b
    CLOUDINARY_CLOUD_NAME=your_cloud_name
    CLOUDINARY_API_KEY=your_api_key
    CLOUDINARY_API_SECRET=your_api_secret

Start the backend:

    npm start

### Frontend Setup

Open another terminal:

    cd client
    npm ci

Create a `.env` file:

    VITE_SERVER_URL=http://localhost:5000

Start the frontend:

    npm run dev

Open http://localhost:5173 in your browser.

## 🔗 REST API Modules

| Module | Base Endpoint |
|---|---|
| Authentication | /api/auth |
| Text-to-Speech | /api/tts |
| Speech History | /api/history |
| Favorites | /api/favorites |
| AI Enhancement | /api/ai |
| Document Processing | /api/documents |
| Daily Usage | /api/usage |
| Administration | /api/admin |
| Health Check | /api/health |

## 🧪 Testing

The application includes functionality for testing:

- Authentication and authorization
- Speech generation
- Audio playback and downloads
- Speech history and favorites
- Document extraction
- AI text enhancement
- Daily usage restrictions
- Administrator access
- Responsive design

## ☁️ Deployment

The application is deployed using:

- Vercel for frontend hosting
- Render for backend hosting
- MongoDB Atlas for database management
- Cloudinary for audio storage

## 🔮 Future Enhancements

- Additional voice customization
- Dark mode
- Speech-to-text conversion
- Additional document formats
- Advanced analytics
- Improved accessibility

## 🎯 Learning Outcomes

This project provides practical experience in:

- Full-stack web development
- REST API development
- Database integration
- Authentication and authorization
- Artificial intelligence integration
- Cloud storage management
- API testing
- Production deployment

## 👨‍💻 Developer

**Kaipa Venkata Raja Vardhan Reddy**

B.Tech – Computer Science and Engineering

GitHub: https://github.com/rajavardhankaipa3

## 🙏 Acknowledgements

- Microsoft Edge TTS
- Groq
- MongoDB
- Cloudinary
- React
- Express.js
- Vercel
- Render

---

⭐ If you find this project useful, consider starring the repository.
