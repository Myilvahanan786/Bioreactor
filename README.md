# 🧬 InSilico BioAssist

> **Data-driven bioprocess optimization for academic and small-scale biotech labs.**

InSilico BioAssist recommends optimal bioprocess parameters using machine learning models trained on fermentation data. It reduces trial-and-error experimentation, saving time and cost.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Dashboard** | Real-time bioprocess metrics, fermentation kinetics, and feature importance |
| **Parameter Optimizer** | ML-powered parameter recommendations with confidence scores |
| **Data Explorer** | Interactive datasets for S. cerevisiae and E. coli with correlation analysis |
| **Model Insights** | Compare Random Forest, XGBoost, and Neural Network performance |
| **Experiment Tracker** | Log, compare, and track optimization experiments |

## 🏗️ Architecture

```
Bioreactor/
├── frontend/               # Web Application
│   ├── index.html          # Main HTML
│   ├── css/
│   │   └── styles.css      # Design system
│   └── js/
│       ├── data.js          # Synthetic data generator
│       ├── charts.js        # Chart.js visualizations
│       ├── optimizer.js     # Optimization logic
│       └── app.js           # Main app orchestration
│
├── backend/                 # Python API Server
│   ├── main.py             # FastAPI server
│   ├── requirements.txt    # Python dependencies
│   ├── data/
│   │   └── generator.py    # Bioprocess data generator
│   └── models/
│       └── ml_engine.py    # ML model training & prediction
│
└── README.md
```

## 🚀 Quick Start

### Frontend Only (No Python required)

Open the frontend directly in your browser:

```bash
# Simply open the HTML file
start frontend/index.html
```

Or use a local server:

```bash
cd frontend
python -m http.server 3000
# Visit http://localhost:3000
```

### Full Stack (Frontend + Backend)

1. **Install Python dependencies:**

```bash
cd backend
pip install -r requirements.txt
```

2. **Start the backend server:**

```bash
cd backend
python main.py
# Server runs at http://localhost:8000
```

The backend serves the frontend automatically at `http://localhost:8000`.

## 🧪 Model Organisms

### Saccharomyces cerevisiae (Yeast)
- **Application:** Ethanol fermentation
- **Optimal:** T=30°C, pH=5.0, DO₂=35%
- **Product:** Ethanol (Yp/s ≈ 0.42 g/g)

### Escherichia coli
- **Application:** Recombinant protein production
- **Optimal:** T=37°C, pH=7.0, DO₂=45%
- **Product:** Recombinant protein

## 📊 ML Models

| Model | Algorithm | Key Strength |
|-------|-----------|-------------|
| **Random Forest** | Ensemble of decision trees | Robust, feature importance |
| **XGBoost** | Gradient boosted trees | Best accuracy |
| **Neural Network** | MLP (64→32→16) | Non-linear patterns |

## 📈 Bioprocess Parameters

### Inputs
| Parameter | Unit | Range |
|-----------|------|-------|
| Temperature | °C | 20–42 |
| pH | — | 4.0–8.0 |
| Dissolved O₂ | % | 10–100 |
| Agitation | RPM | 100–1000 |
| Feed Rate | g/L/h | 0.1–10 |
| Substrate Conc. | g/L | 5–200 |
| Inoculum Size | % v/v | 1–20 |
| Incubation Time | hours | 2–72 |

### Outputs
| Parameter | Unit |
|-----------|------|
| Biomass Yield | g/L |
| Product Titer | g/L |
| Growth Rate (μ) | h⁻¹ |
| Productivity | g/L/h |

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Chart.js
- **Backend:** Python 3.10+, FastAPI, scikit-learn, XGBoost
- **Data:** Synthetic datasets based on Monod kinetics

## 📄 License

MIT License — Academic & Research Use

---

*Built for the biotech community 🧬*
