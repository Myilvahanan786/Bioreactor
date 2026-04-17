"""
InSilico BioAssist — Data Generator
Generates synthetic bioprocess datasets for yeast and E. coli
using kinetic models from published literature.
"""

import numpy as np
import pandas as pd
from typing import Dict, Tuple, Optional


class BioprocessDataGenerator:
    """
    Generates realistic fermentation data using Monod kinetics,
    Arrhenius temperature dependence, and empirical correlations.
    """

    def __init__(self, seed: int = 42):
        self.rng = np.random.RandomState(seed)

    def _monod(self, S: float, mu_max: float, Ks: float) -> float:
        """Monod growth kinetics: μ = μ_max · S / (Ks + S)"""
        return mu_max * S / (Ks + S)

    def _temp_factor(self, T: float, T_opt: float, sigma: float = 5.0) -> float:
        """Gaussian temperature dependence around optimum"""
        return np.exp(-0.5 * ((T - T_opt) / sigma) ** 2)

    def _ph_factor(self, pH: float, pH_opt: float, sigma: float = 1.0) -> float:
        """Gaussian pH dependence around optimum"""
        return np.exp(-0.5 * ((pH - pH_opt) / sigma) ** 2)

    def generate_yeast_data(self, n_samples: int = 500) -> pd.DataFrame:
        """
        Generate S. cerevisiae ethanol fermentation dataset.

        Parameters modeled:
        - Optimal T: 30°C, pH: 5.0
        - μ_max: 0.45 h⁻¹, Ks: 15 g/L
        - Product: Ethanol (Yp/s ~ 0.42 g/g)
        """
        data = []

        for _ in range(n_samples):
            # Input parameters
            temp = np.clip(self.rng.normal(30, 4), 20, 42)
            ph = np.clip(self.rng.normal(5.5, 0.8), 4.0, 8.0)
            DO = np.clip(self.rng.normal(30, 15), 10, 100)
            agitation = np.clip(self.rng.normal(300, 150), 100, 1000)
            feed_rate = np.clip(self.rng.normal(2.5, 1.5), 0.1, 10)
            substrate = np.clip(self.rng.normal(80, 40), 5, 200)
            inoculum = np.clip(self.rng.normal(8, 4), 1, 20)
            time = np.clip(self.rng.normal(36, 12), 2, 72)

            # Environmental factors
            t_fac = self._temp_factor(temp, 30, 5)
            p_fac = self._ph_factor(ph, 5.0, 1.2)
            do_fac = 1 - np.exp(-DO / 25)
            ag_fac = min(1, agitation / 350)

            # Growth rate (Monod + environmental)
            mu_max_eff = 0.45 * t_fac * p_fac * do_fac
            mu = self._monod(substrate, mu_max_eff, 15)
            growth_rate = np.clip(mu + self.rng.normal(0, 0.02), 0.05, 0.55)

            # Biomass yield
            time_fac = 1 - np.exp(-time / 20)
            biomass = substrate * 0.12 * t_fac * p_fac * do_fac * ag_fac
            biomass_yield = np.clip(
                biomass * time_fac * (inoculum / 10 + 0.5) + self.rng.normal(0, 0.8),
                0.5, 35
            )

            # Product titer (ethanol)
            product_base = substrate * 0.42 * t_fac * p_fac
            product_titer = np.clip(
                product_base * time_fac * (feed_rate / 3 + 0.3) + self.rng.normal(0, 2),
                0.1, 90
            )

            # Volumetric productivity
            productivity = np.clip(product_titer / max(time, 1) + self.rng.normal(0, 0.05), 0.01, 3)

            data.append({
                'temperature': round(temp, 1),
                'ph': round(ph, 2),
                'dissolved_oxygen': round(DO, 1),
                'agitation_speed': round(agitation),
                'feed_rate': round(feed_rate, 2),
                'substrate_conc': round(substrate, 1),
                'inoculum_size': round(inoculum, 1),
                'incubation_time': round(time, 1),
                'biomass_yield': round(biomass_yield, 2),
                'product_titer': round(product_titer, 2),
                'growth_rate': round(growth_rate, 4),
                'productivity': round(productivity, 3)
            })

        return pd.DataFrame(data)

    def generate_ecoli_data(self, n_samples: int = 500) -> pd.DataFrame:
        """
        Generate E. coli recombinant protein production dataset.

        Parameters modeled:
        - Optimal T: 37°C, pH: 7.0
        - μ_max: 0.65 h⁻¹, Ks: 10 g/L
        - Product: Recombinant protein
        """
        data = []

        for _ in range(n_samples):
            temp = np.clip(self.rng.normal(37, 3), 20, 42)
            ph = np.clip(self.rng.normal(7.0, 0.5), 4.0, 8.0)
            DO = np.clip(self.rng.normal(40, 18), 10, 100)
            agitation = np.clip(self.rng.normal(400, 150), 100, 1000)
            feed_rate = np.clip(self.rng.normal(3.0, 1.8), 0.1, 10)
            substrate = np.clip(self.rng.normal(60, 30), 5, 200)
            inoculum = np.clip(self.rng.normal(5, 3), 1, 20)
            time = np.clip(self.rng.normal(24, 10), 2, 72)

            t_fac = self._temp_factor(temp, 37, 4)
            p_fac = self._ph_factor(ph, 7.0, 0.8)
            do_fac = 1 - np.exp(-DO / 30)
            ag_fac = min(1, agitation / 400)

            mu_max_eff = 0.65 * t_fac * p_fac * do_fac
            mu = self._monod(substrate, mu_max_eff, 10)
            growth_rate = np.clip(mu + self.rng.normal(0, 0.03), 0.05, 0.75)

            time_fac = 1 - np.exp(-time / 15)
            biomass = substrate * 0.15 * t_fac * p_fac * do_fac * ag_fac
            biomass_yield = np.clip(
                biomass * time_fac * (inoculum / 8 + 0.4) + self.rng.normal(0, 1),
                0.5, 40
            )

            # Recombinant protein
            product_base = substrate * 0.08 * t_fac * p_fac
            induction_fac = 1.2 if feed_rate > 1.5 else 0.7
            product_titer = np.clip(
                product_base * time_fac * induction_fac + self.rng.normal(0, 0.5),
                0.01, 15
            )

            productivity = np.clip(product_titer / max(time, 1) + self.rng.normal(0, 0.02), 0.001, 1)

            data.append({
                'temperature': round(temp, 1),
                'ph': round(ph, 2),
                'dissolved_oxygen': round(DO, 1),
                'agitation_speed': round(agitation),
                'feed_rate': round(feed_rate, 2),
                'substrate_conc': round(substrate, 1),
                'inoculum_size': round(inoculum, 1),
                'incubation_time': round(time, 1),
                'biomass_yield': round(biomass_yield, 2),
                'product_titer': round(product_titer, 2),
                'growth_rate': round(growth_rate, 4),
                'productivity': round(productivity, 3)
            })

        return pd.DataFrame(data)

    def generate_time_course(
        self,
        params: Dict,
        organism: str = 'yeast',
        duration: float = 48,
        dt: float = 0.5
    ) -> pd.DataFrame:
        """Generate a fermentation time-course simulation."""
        opt_temp = 30 if organism == 'yeast' else 37
        opt_ph = 5.0 if organism == 'yeast' else 7.0
        mu_max = 0.45 if organism == 'yeast' else 0.65
        Ks = 15 if organism == 'yeast' else 10
        Yxs = 0.12 if organism == 'yeast' else 0.15
        Yps = 0.42 if organism == 'yeast' else 0.08

        t_fac = self._temp_factor(params.get('temperature', opt_temp), opt_temp, 5)
        p_fac = self._ph_factor(params.get('ph', opt_ph), opt_ph, 1)

        S = params.get('substrate_conc', 80)
        X = params.get('inoculum_size', 5)
        P = 0
        records = []

        t = 0
        while t <= duration:
            mu = mu_max * t_fac * p_fac * S / (Ks + S)
            dX = mu * X * dt
            dS = -dX / Yxs
            dP = dX * Yps / Yxs

            X = max(0, X + dX)
            S = max(0, S + dS)
            P = max(0, P + dP)

            if t % 2 < dt:
                records.append({
                    'time': round(t, 1),
                    'biomass': round(X, 2),
                    'substrate': round(S, 2),
                    'product': round(P, 2)
                })

            t += dt

        return pd.DataFrame(records)
