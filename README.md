# TicketIQ – AI Support Ticket Triage & Vector Search

TicketIQ is an AI-powered IT Support Desk that automates support ticket classification, priority assignment, and similar ticket detection using Machine Learning and Oracle AI Vector Search.

## Features

- **AI Ticket Classification:** Automatically predicts ticket categories using NLP models.
- **Priority Assignment:** Assigns Critical, High, Medium, or Low priority based on severity and impact.
- **Semantic Search:** Generates 384-dimensional vector embeddings to identify similar historical tickets.
- **Suggested Solutions:** Retrieves resolutions from previously resolved similar tickets.
- **Feedback Learning:** Allows administrators to correct predictions and retrain the classification model.
- **Role-Based Access:** Supports User, Agent, and Admin roles.
- **Duplicate Detection:** Identifies potentially duplicate support tickets.
- **SLA Tracking:** Tracks resolution deadlines based on ticket priority.
- **Dashboard & Reports:** Provides ticket statistics, status tracking, and performance insights.

## How It Works

```mermaid
flowchart TD
    A[User submits a support ticket] --> B[Clean the ticket description]
    B --> C[NLP model predicts category]
    C --> D[Severity and impact rules set priority]
    D --> E[Sentence Transformers generate 384-d embedding]
    E --> F[Vector similarity search finds related tickets]
    F --> G[Resolved tickets provide suggested solutions]
    G --> H[Admin corrects predictions]
    H -. Retrain model .-> C
```

## Tech Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI, Pydantic |
| Frontend | React 18, Vite, Tailwind CSS |
| Database | Oracle AI Database 23ai, SQLite |
| ORM | SQLAlchemy 2.0 |
| Machine Learning | scikit-learn |
| NLP & Embeddings | TF-IDF, Sentence Transformers |
| Vector Search | Oracle AI Vector Search, Cosine Similarity |
| Authentication | JWT, scrypt |
| API Documentation | Swagger UI |

## Project Structure

```text
ticketiq/
├── api.py
├── ml.py
├── data.py
├── common.py
├── train.py
├── requirements.txt
├── requirements-st.txt
├── .env.example
├── models/
│   ├── category.joblib
│   └── metrics.json
└── frontend/
    ├── index.html
    └── src/
        ├── main.jsx
        ├── api.js
        ├── index.css
        ├── components/
        └── pages/
```

## Prerequisites

- Python 3.12+
- Node.js 20+
- npm
- Oracle AI Database 23ai+ (optional)
- Git

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ticketiq
```

### 2. Configure Environment

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables:

```env
JWT_SECRET=your_secret_key
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_password
```

For SQLite, leave `DATABASE_URL` unset.

For Oracle:

```env
DATABASE_URL=oracle+oracledb://ticketiq:your_password@localhost:1521/?service_name=FREEPDB1
```

### 3. Set Up the Backend

Create and activate a virtual environment:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

For semantic embeddings:

```bash
pip install -r requirements-st.txt
```

Train the machine learning model:

```bash
python train.py
```

### 4. Start the Backend

```bash
uvicorn api:app --reload
```

Backend URLs:

- API: http://localhost:8000
- API Documentation: http://localhost:8000/docs
- Health Check: http://localhost:8000/health

### 5. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application:

http://localhost:5173

## Database Configuration

TicketIQ supports two database configurations:

**SQLite**
- Default database for local development.
- Requires no additional database installation.

**Oracle AI Database 23ai**
- Supports native vector storage using `VECTOR(384, FLOAT32)`.
- Uses cosine distance through `VECTOR_DISTANCE`.
- Requires an Oracle database user with appropriate permissions.

Create the Oracle user using a privileged account:

```sql
CREATE USER ticketiq IDENTIFIED BY your_password
DEFAULT TABLESPACE users
QUOTA UNLIMITED ON users;

GRANT CONNECT, RESOURCE TO ticketiq;
```

Database tables are initialized by SQLAlchemy when the backend starts.

## Application Roles

| Role | Permissions |
|---|---|
| User | Create tickets, check duplicates, view own tickets |
| Agent | View tickets, assign tickets, record resolutions |
| Admin | Manage users, categories, predictions, and model retraining |

## Machine Learning Workflow

1. User submits a support ticket.
2. Text preprocessing cleans the ticket description.
3. NLP classification predicts the ticket category.
4. Severity and impact rules determine priority.
5. Sentence Transformers generate a 384-dimensional embedding.
6. Vector similarity search retrieves related historical tickets.
7. Resolved tickets provide suggested solutions.
8. Admin corrections can be used for subsequent model retraining.

## SLA Configuration

| Priority | Resolution SLA |
|---|---:|
| Critical | 4 Hours |
| High | 24 Hours |
| Medium | 72 Hours |
| Low | 168 Hours |

## API Testing

Interactive API documentation is available at:

http://localhost:8000/docs

Postman can also be used to test the REST API. Authenticate through `POST /login` and use the returned JWT for protected endpoints.

## License

This project is developed for educational and portfolio purposes.
