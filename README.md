

\# Voice Studio – Text-to-Speech Application



Voice Studio is a full-stack web application that converts

written text into natural-sounding speech. It allows users

to select different languages and voices, generate speech,

listen to audio, and download generated MP3 files.



The project demonstrates full-stack web development,

REST API integration, responsive UI design, backend

security, and audio file management.



\## Features



\- Text-to-speech conversion

\- Support for 8 language and locale options

\- 16 male and female voice options

\- Dynamic voice selection based on language

\- Audio playback using an integrated audio player

\- MP3 audio download

\- Real-time character and word counting

\- Maximum 500-character input validation

\- Loading animations and progress indicators

\- Responsive dark-themed user interface

\- Success and error notifications

\- REST API endpoints

\- API rate limiting

\- Automatic cleanup of expired audio files



\## Technology Stack



\### Frontend



\- React.js

\- Vite

\- JavaScript

\- HTML5

\- CSS3

\- Axios



\### Backend



\- Node.js

\- Express.js

\- node-edge-tts

\- Helmet

\- CORS

\- Express Rate Limit

\- dotenv



\### Development Tools



\- Visual Studio Code

\- Postman

\- Git

\- GitHub

\- Nodemon



\## Supported Languages



| Language | Locale |

|----------|--------|

| English (US) | en-US |

| English (India) | en-IN |

| Hindi | hi-IN |

| Telugu | te-IN |

| Tamil | ta-IN |

| Spanish | es-ES |

| French | fr-FR |

| German | de-DE |



\## System Architecture


## Application Screenshots

### Main Interface

![Voice Studio Homepage](screenshots/homepage.png)

### Language and Voice Selection

![Voice Selection](screenshots/voice-selection.png)

### Successful Speech Generation

![Speech Generation](screenshots/speech-generated.png)

### Input Validation

![Input Validation](screenshots/validation.png)

### API Testing with Postman

![API Testing](screenshots/api-testing.png)


```mermaid

flowchart TD

&#x20;   A\[User] --> B\[React Frontend]

&#x20;   B --> C\[Axios REST API]

&#x20;   C --> D\[Express Backend]

&#x20;   D --> E\[Input Validation]

&#x20;   E --> F\[Edge TTS Service]

&#x20;   F --> G\[Generated MP3 File]

&#x20;   G --> D

&#x20;   D --> B

&#x20;   B --> H\[Audio Playback and Download]

```



\## Project Structure



```text

TextToSpeechApp/

├── client/

│   ├── src/

│   │   ├── services/

│   │   │   └── api.js

│   │   ├── App.jsx

│   │   ├── App.css

│   │   └── index.css

│   ├── .env.example

│   ├── package.json

│   └── package-lock.json

├── server/

│   ├── controllers/

│   ├── routes/

│   ├── services/

│   ├── utils/

│   ├── .env.example

│   ├── server.js

│   ├── package.json

│   └── package-lock.json

├── postman/

│   └── Voice Studio APIs.postman\_collection.json

├── .gitignore

└── README.md

```



\## Installation and Setup



\### Prerequisites



\- Node.js compatible with the project's dependencies

\- npm

\- Git

\- Internet connection



\### 1. Clone the Repository



Clone this repository using Git and navigate into

the downloaded project directory.



\### 2. Configure the Backend



Open a terminal in the project root.



```powershell

cd server

npm install

Copy-Item .env.example .env

```



Backend environment configuration:



```env

PORT=5000

CLIENT\_URL=http://localhost:5173

NODE\_ENV=development

```



Start the backend:



```powershell

npm run dev

```



Backend URL:



http://localhost:5000



\### 3. Configure the Frontend



Open a separate terminal in the project root.



```powershell

cd client

npm install

Copy-Item .env.example .env

```



Frontend environment configuration:



```env

VITE\_SERVER\_URL=http://localhost:5000

```



Start the frontend:



```powershell

npm run dev

```



Frontend URL:



http://localhost:5173



\## API Documentation



| Method | Endpoint | Description |

|--------|----------|-------------|

| GET | / | API status |

| GET | /api/health | Backend health check |

| GET | /api/voices | Retrieve all supported voices |

| GET | /api/voices?language=te-IN | Filter voices by language |

| POST | /api/tts | Generate speech from text |

| GET | /audio/:filename | Retrieve generated audio |



\### Generate Speech



Endpoint:



POST /api/tts



Request body:



```json

{

&#x20; "text": "Welcome to Voice Studio.",

&#x20; "language": "en-US",

&#x20; "voice": "en-US-JennyNeural"

}

```



Example successful response:



```json

{

&#x20; "success": true,

&#x20; "message": "Speech generated successfully.",

&#x20; "audioUrl": "/audio/example.mp3"

}

```



The actual audio filename is generated dynamically.



\## API Testing



The Postman collection is available in the postman

directory.



The API testing process covers:



\- Backend health check

\- Retrieval of supported voices

\- Language-based voice filtering

\- Successful speech generation

\- Empty text validation

\- Invalid voice validation

\- Character limit validation

\- Unknown endpoint handling

\- API rate limiting



Import the collection into Postman and configure the

base\_url variable as http://localhost:5000.



\## Security and Validation



\- HTTP security headers using Helmet

\- Environment-based CORS configuration

\- Maximum request body size of 20 KB

\- Maximum text length of 500 characters

\- Language and voice compatibility validation

\- Rate limiting of 10 speech requests per minute

&#x20; per client IP

\- Centralized error handling

\- Environment configuration excluded from Git

\- Unique filenames for generated audio files



\## Audio File Management



Generated MP3 files are temporarily stored in the

server/audio directory.



The backend checks for expired audio files every

15 minutes and removes files older than one hour.



Users should download their audio before it expires.



\## How to Use



1\. Enter text in the input area.

2\. Select a preferred language.

3\. Choose an available voice.

4\. Click Generate Speech.

5\. Listen to the generated audio.

6\. Download the MP3 file if required.



\## Limitations



\- An active internet connection is required for

&#x20; speech generation.

\- Text input is limited to 500 characters per request.

\- Generated audio files are temporary.

\- The application depends on an external speech service

&#x20; through the unofficial node-edge-tts package.

\- External service changes may affect speech generation.

\- Generated audio URLs are not protected by authentication.

\- Persistent user accounts and conversion history

&#x20; are not currently implemented.



\## Future Enhancements



\- Speech speed and pitch controls

\- Additional languages and voices

\- User authentication

\- Text file upload

\- Persistent conversion history

\- Cloud-based audio storage

\- Accessibility improvements



\## Project Status



Core development and local API testing are completed.

Deployment is planned as the next stage.



\## Author



Kaipa Venkata Raja Vardhan Reddy



B.Tech – Computer Science and Engineering



Developed as a Web Development Internship Project.



