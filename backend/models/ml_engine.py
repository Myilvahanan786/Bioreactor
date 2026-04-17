"""
InSilico BioAssist — ML Model Engine
Trains and manages Random Forest, XGBoost, and Neural Network models
for bioprocess parameter optimization.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import r2_score, mean_squared_error, mean_absolute_error
from sklearn.neural_network import MLPRegressor
import joblib
import os
from typing import Dict, Tuple, Optional, List

try:
    from xgboost import XGBRegressor
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False


class BioprocessMLEngine:
    """
    Machine learning engine for bioprocess optimization.
    Supports Random Forest, XGBoost, and Neural Network models.
    """

    FEATURE_COLS = [
        'temperature', 'ph', 'dissolved_oxygen', 'agitation_speed',
        'feed_rate', 'substrate_conc', 'inoculum_size', 'incubation_time'
    ]

    TARGET_COLS = [
        'biomass_yield', 'product_titer', 'growth_rate', 'productivity'
    ]

    def __init__(self, model_dir: str = 'saved_models'):
        self.model_dir = model_dir
        os.makedirs(model_dir, exist_ok=True)
        self.models = {}
        self.scalers = {}
        self.metrics = {}

    def train_all(self, data: pd.DataFrame, organism: str = 'yeast') -> Dict:
        """Train all model types on the given dataset."""
        X = data[self.FEATURE_COLS].values
        results = {}

        for target in self.TARGET_COLS:
            y = data[target].values
            results[target] = {}

            # Scale features
            scaler = StandardScaler()
            X_scaled = scaler.fit_transform(X)
            self.scalers[f'{organism}_{target}'] = scaler

            X_train, X_test, y_train, y_test = train_test_split(
                X_scaled, y, test_size=0.2, random_state=42
            )

            # 1. Random Forest
            rf = RandomForestRegressor(
                n_estimators=100, max_depth=12, min_samples_split=5,
                random_state=42, n_jobs=-1
            )
            rf.fit(X_train, y_train)
            rf_pred = rf.predict(X_test)
            rf_cv = cross_val_score(rf, X_scaled, y, cv=5, scoring='r2')

            rf_metrics = {
                'r2': round(r2_score(y_test, rf_pred), 3),
                'rmse': round(np.sqrt(mean_squared_error(y_test, rf_pred)), 3),
                'mae': round(mean_absolute_error(y_test, rf_pred), 3),
                'cv_scores': [round(s, 3) for s in rf_cv],
                'feature_importance': dict(zip(
                    self.FEATURE_COLS,
                    [round(fi, 4) for fi in rf.feature_importances_]
                ))
            }

            self.models[f'{organism}_{target}_rf'] = rf
            results[target]['rf'] = rf_metrics

            # 2. XGBoost
            if HAS_XGBOOST:
                xgb = XGBRegressor(
                    n_estimators=150, max_depth=8, learning_rate=0.1,
                    subsample=0.8, colsample_bytree=0.8,
                    random_state=42, verbosity=0
                )
                xgb.fit(X_train, y_train)
                xgb_pred = xgb.predict(X_test)
                xgb_cv = cross_val_score(xgb, X_scaled, y, cv=5, scoring='r2')

                xgb_metrics = {
                    'r2': round(r2_score(y_test, xgb_pred), 3),
                    'rmse': round(np.sqrt(mean_squared_error(y_test, xgb_pred)), 3),
                    'mae': round(mean_absolute_error(y_test, xgb_pred), 3),
                    'cv_scores': [round(s, 3) for s in xgb_cv],
                    'feature_importance': dict(zip(
                        self.FEATURE_COLS,
                        [round(fi, 4) for fi in xgb.feature_importances_]
                    ))
                }

                self.models[f'{organism}_{target}_xgb'] = xgb
                results[target]['xgb'] = xgb_metrics

            # 3. Neural Network
            nn = MLPRegressor(
                hidden_layer_sizes=(64, 32, 16),
                activation='relu',
                solver='adam',
                max_iter=500,
                random_state=42,
                early_stopping=True,
                validation_fraction=0.1
            )
            nn.fit(X_train, y_train)
            nn_pred = nn.predict(X_test)
            nn_cv = cross_val_score(nn, X_scaled, y, cv=5, scoring='r2')

            nn_metrics = {
                'r2': round(r2_score(y_test, nn_pred), 3),
                'rmse': round(np.sqrt(mean_squared_error(y_test, nn_pred)), 3),
                'mae': round(mean_absolute_error(y_test, nn_pred), 3),
                'cv_scores': [round(s, 3) for s in nn_cv]
            }

            self.models[f'{organism}_{target}_nn'] = nn
            results[target]['nn'] = nn_metrics

        self.metrics[organism] = results
        return results

    def predict(
        self,
        params: Dict[str, float],
        organism: str = 'yeast',
        model_type: str = 'rf'
    ) -> Dict[str, float]:
        """Predict bioprocess outputs for given parameters."""
        X = np.array([[params.get(col, 0) for col in self.FEATURE_COLS]])

        predictions = {}
        for target in self.TARGET_COLS:
            scaler_key = f'{organism}_{target}'
            model_key = f'{organism}_{target}_{model_type}'

            if scaler_key in self.scalers and model_key in self.models:
                X_scaled = self.scalers[scaler_key].transform(X)
                pred = self.models[model_key].predict(X_scaled)[0]
                predictions[target] = round(float(pred), 4)
            else:
                predictions[target] = 0.0

        return predictions

    def get_feature_importance(
        self,
        organism: str = 'yeast',
        target: str = 'biomass_yield',
        model_type: str = 'rf'
    ) -> List[Dict]:
        """Get feature importance rankings."""
        model_key = f'{organism}_{target}_{model_type}'
        model = self.models.get(model_key)

        if model and hasattr(model, 'feature_importances_'):
            importances = model.feature_importances_
            features = [
                {'name': col, 'importance': round(float(imp), 4)}
                for col, imp in zip(self.FEATURE_COLS, importances)
            ]
            return sorted(features, key=lambda x: x['importance'], reverse=True)

        return []

    def optimize(
        self,
        current_params: Dict[str, float],
        organism: str = 'yeast',
        model_type: str = 'rf',
        target: str = 'biomass_yield',
        n_iterations: int = 100
    ) -> Dict:
        """
        Find optimal parameters using random search + model predictions.
        """
        param_ranges = {
            'temperature': (20, 42),
            'ph': (4.0, 8.0),
            'dissolved_oxygen': (10, 100),
            'agitation_speed': (100, 1000),
            'feed_rate': (0.1, 10),
            'substrate_conc': (5, 200),
            'inoculum_size': (1, 20),
            'incubation_time': (2, 72)
        }

        best_params = dict(current_params)
        best_score = float('-inf')

        for _ in range(n_iterations):
            candidate = {}
            for param, (low, high) in param_ranges.items():
                # Perturb around current with some exploration
                center = current_params.get(param, (low + high) / 2)
                spread = (high - low) * 0.3
                candidate[param] = np.clip(
                    np.random.normal(center, spread), low, high
                )

            preds = self.predict(candidate, organism, model_type)
            score = preds.get(target, 0)

            if score > best_score:
                best_score = score
                best_params = candidate

        # Predict all outputs with best params
        best_predictions = self.predict(best_params, organism, model_type)

        # Calculate adjustments
        adjustments = []
        param_names = {
            'temperature': 'Temperature', 'ph': 'pH',
            'dissolved_oxygen': 'Dissolved O₂', 'agitation_speed': 'Agitation',
            'feed_rate': 'Feed Rate', 'substrate_conc': 'Substrate',
            'inoculum_size': 'Inoculum', 'incubation_time': 'Incubation Time'
        }
        param_units = {
            'temperature': '°C', 'ph': '', 'dissolved_oxygen': '%',
            'agitation_speed': 'RPM', 'feed_rate': 'g/L/h',
            'substrate_conc': 'g/L', 'inoculum_size': '% v/v',
            'incubation_time': 'h'
        }

        for key, opt_val in best_params.items():
            current = current_params.get(key, 0)
            diff = opt_val - current

            if abs(diff) > 0.5:
                pct = (diff / max(abs(current), 0.01)) * 100
                adjustments.append({
                    'name': param_names.get(key, key),
                    'current': round(current, 2),
                    'recommended': round(opt_val, 2),
                    'unit': param_units.get(key, ''),
                    'change': 'increase' if diff > 0 else 'decrease',
                    'change_pct': round(pct, 1)
                })
            else:
                adjustments.append({
                    'name': param_names.get(key, key),
                    'current': round(current, 2),
                    'recommended': round(opt_val, 2),
                    'unit': param_units.get(key, ''),
                    'change': 'optimal',
                    'change_pct': 0
                })

        return {
            'optimal_params': {k: round(v, 2) for k, v in best_params.items()},
            'predicted': best_predictions,
            'adjustments': adjustments,
            'confidence': round(min(95, max(60, 92 - len([a for a in adjustments if a['change'] != 'optimal']) * 3)), 1)
        }

    def save_models(self, organism: str = 'yeast'):
        """Save trained models to disk."""
        for key, model in self.models.items():
            if key.startswith(organism):
                path = os.path.join(self.model_dir, f'{key}.pkl')
                joblib.dump(model, path)

        for key, scaler in self.scalers.items():
            if key.startswith(organism):
                path = os.path.join(self.model_dir, f'{key}_scaler.pkl')
                joblib.dump(scaler, path)

    def load_models(self, organism: str = 'yeast') -> bool:
        """Load pre-trained models from disk."""
        loaded = False
        for target in self.TARGET_COLS:
            for model_type in ['rf', 'xgb', 'nn']:
                model_key = f'{organism}_{target}_{model_type}'
                model_path = os.path.join(self.model_dir, f'{model_key}.pkl')
                scaler_path = os.path.join(self.model_dir, f'{organism}_{target}_scaler.pkl')

                if os.path.exists(model_path):
                    self.models[model_key] = joblib.load(model_path)
                    loaded = True
                if os.path.exists(scaler_path):
                    self.scalers[f'{organism}_{target}'] = joblib.load(scaler_path)

        return loaded
