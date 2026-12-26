# 🚀 CampusAI — Your Intelligent Student Learning Universe

**CampusAI** is an AI-powered student productivity and learning platform designed to transform the way students learn, organize, collaborate, and grow.

It combines an immersive 3D digital environment, an intelligent AI learning companion, smart study tools, and collaborative workspaces into one unified platform.

Instead of switching between multiple applications, students can manage their learning journey in one intelligent environment.

---

## ✨ Key Features

### 🌌 1. Immersive 3D Learning Universe
- Interactive 3D student environment.
- Floating educational objects and workspaces.
- Animated environments and smooth transitions.
- Interactive workspace portals.
- Modern glassmorphism-inspired interface.

### 🤖 2. Buddy AI — Personal Learning Companion
- AI-powered student assistant.
- Interactive AI conversations.
- Learning assistance and doubt clarification.
- Context-aware student guidance.
- Multiple AI learning modes.
- Powered by Google Gemini.

### 📚 3. Smart Study Tools

**Notes Studio**
- Generate and organize AI-assisted study notes.
- Simplify complex concepts.

**Flashcard Lab**
- Generate flashcards for learning and revision.
- Support active recall and practice.

**Mind Map Generator**
- Convert topics into structured mind maps.
- Visualize relationships between concepts.

**Study Scheduler**
- Organize study activities and schedules.

**Revision Center**
- Support structured revision and learning.

**Resource Library**
- Organize useful learning resources.

### 👥 4. Collaboration & Social Learning
- Virtual study rooms.
- Real-time communication.
- Collaborative study workspaces.
- Student communities.
- Knowledge and resource sharing.
- Collaboration notifications.

### 🎯 5. Student Productivity
- Personalized student experience.
- Learning workspace organization.
- Notifications and progress-oriented experiences.
- Interactive student dashboard.

### 🔐 6. Security & Reliability
- FastAPI backend.
- Backend-managed AI integration.
- Environment-based API configuration.
- Authentication and authorization features.
- Input validation and error handling.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Backend | Python, FastAPI |
| AI Integration | Google Gemini API |
| 3D Experience | Web-based 3D rendering |
| Styling | CSS |
| Development | VS Code, Google Antigravity |
| API Communication | REST APIs |

---

## 📁 Project Structure

```text
CampusAI/
│
├── backend/
│   ├── app/
│   ├── .venv/
│   ├── .env
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

*The structure above illustrates the main project organization. Individual files may vary.*

---

## ⚙️ Installation & Setup

### Prerequisites

Install the following:

- Python 3.12+
- Node.js and npm
- Git
- Google Gemini API key

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd campusAi
```

### 2. Backend Setup

Navigate to the backend:

```powershell
cd backend
```

Create a virtual environment if one does not already exist:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

### 3. Configure Gemini API

Create a `.env` file inside the backend directory.

Add your Gemini API key using the environment variable name expected by the backend configuration.

Example:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Get your API key from:

https://aistudio.google.com/app/apikey

**Security:** Never upload your `.env` file or expose your API key publicly.

### 4. Start the Backend

From the backend directory:

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend URL:

```text
http://127.0.0.1:8000
```

Health endpoint:

```text
http://127.0.0.1:8000/api/health
```

### 5. Frontend Setup

Open another terminal:

```powershell
cd D:\campusAi\frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

---

## 🔑 Environment Variables

Configure the environment variables required by your backend.

Example:

```env
GEMINI_API_KEY=your_api_key
```

Use the exact variable names expected by your application's configuration.

Keep `.env` files private and maintain a sanitized `.env.example` for other developers.

---

## 🧠 How CampusAI Works

CampusAI combines three major components:

1. **Interactive Frontend:** Provides the immersive student experience and 3D workspaces.
2. **FastAPI Backend:** Handles application APIs, backend operations, and secure AI requests.
3. **Google Gemini:** Powers AI-assisted learning and intelligent student interactions.

The frontend communicates with the backend, which securely handles requests to the Gemini API.

---

## 🎯 Project Vision

The vision of CampusAI is to create a unified digital learning environment where students can:

- Learn concepts more effectively.
- Get assistance whenever they have doubts.
- Create personalized study materials.
- Organize their academic activities.
- Collaborate with other students.
- Improve their learning experience through AI.

**CampusAI is more than a chatbot. It is an intelligent learning environment built around students.**

---

## 🚀 Future Possibilities

Potential future improvements include:

- Voice-enabled AI learning companion.
- Personalized AI learning memory.
- Advanced learning analytics.
- Intelligent study recommendations.
- Enhanced collaborative learning.
- Autonomous study assistance.

---

## 👨‍💻 Development

CampusAI was developed as an AI-powered student productivity and learning platform using modern frontend technologies, Python backend development, and generative AI.

---

## 📄 License

Choose and add an appropriate open-source license before permitting others to reuse or distribute this project.

---

**CampusAI — Learn Smarter. Grow Faster. Explore Further.** 🌌
