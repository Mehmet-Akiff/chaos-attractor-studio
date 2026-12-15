# Chaos Attractor Studio

Interactive 3D **4th-Order Runge-Kutta (RK4)** dynamical systems laboratory and **Lyapunov divergence explorer** built with TypeScript, Vite, and `devicePixelRatio`-aware HTML5 Canvas.

- **Live Demo**: [https://mehmet-akiff.github.io/chaos-attractor-studio/](https://mehmet-akiff.github.io/chaos-attractor-studio/)
- **Source**: [https://github.com/Mehmet-Akiff/chaos-attractor-studio](https://github.com/Mehmet-Akiff/chaos-attractor-studio)

## Features

- **Four Continuous Nonlinear Systems**:
  - **Lorenz Attractor** ($\sigma = 10, \rho = 28, \beta = 8/3, \Delta t = 0.005$)
  - **Rössler Attractor** ($a = 0.2, b = 0.2, c = 5.7, \Delta t = 0.01$)
  - **Aizawa Attractor** ($a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, f = 0.1, \Delta t = 0.01$)
  - **Double Pendulum** — Exact coupled Euler-Lagrange ODEs ($m_1=m_2=1, L_1=L_2=1, g=9.81, \Delta t = 0.004$) with live articulated 2-link rig overlay and mechanical energy drift telemetry $|\Delta E / E_0|$
- **Butterfly Effect Twin Trajectories**: Simulates Trajectory A ($\mathbf{y}_0$) and Trajectory B ($\mathbf{y}_0 + 10^{-6}\hat{e}_1$) simultaneously, plotting live Euclidean separation $\delta(t) = \|\mathbf{y}_A - \mathbf{y}_B\|_2$.
- **Live Lyapunov Divergence & Benettin $\lambda_{\max}$**: Plots $\ln(\delta(t)/\delta_0)$ in real time alongside a periodically renormalized Benettin shadow tangent estimator for finite-time maximal Lyapunov exponent $\lambda_{\max}$.
- **Interactive 3D Orbit Viewport**: Velocity-colored neon trails, drag-to-orbit camera, scroll-to-zoom, auto-orbit toggle, and real-time parameter sliders.

## Architecture

```mermaid
flowchart LR
    UI["main.ts + Parameter Sliders"] --> SIM["ChaosSimulation (src/math/lyapunov.ts)"]
    SYS["ODE Vector Fields (src/math/systems.ts)"] --> SIM
    RK4["stepRK4 Integrator (src/math/rk4.ts)"] --> SIM
    SIM -->|"3D Trails & Rig State"| VP["Viewport3D Canvas (src/render/viewport3d.ts)"]
    SIM -->|"ln(delta/delta0) & lambda_max"| LC["LyapunovChart Canvas (src/render/lyapunov_chart.ts)"]
```

## Mathematical Formulation

### Classical 4th-Order Runge-Kutta (`stepRK4`)

For $\dot{\mathbf{y}} = \mathbf{f}(\mathbf{y}, t)$:

$$
\begin{aligned}
\mathbf{k}_1 &= \mathbf{f}(\mathbf{y}_n, t_n), &
\mathbf{k}_2 &= \mathbf{f}(\mathbf{y}_n + \tfrac{\Delta t}{2}\mathbf{k}_1, t_n + \tfrac{\Delta t}{2}), \\
\mathbf{k}_3 &= \mathbf{f}(\mathbf{y}_n + \tfrac{\Delta t}{2}\mathbf{k}_2, t_n + \tfrac{\Delta t}{2}), &
\mathbf{k}_4 &= \mathbf{f}(\mathbf{y}_n + \Delta t\,\mathbf{k}_3, t_n + \Delta t), \\
\mathbf{y}_{n+1} &= \mathbf{y}_n + \frac{\Delta t}{6}(\mathbf{k}_1 + 2\mathbf{k}_2 + 2\mathbf{k}_3 + \mathbf{k}_4).
\end{aligned}
$$

### Benettin Maximal Lyapunov Exponent

A shadow state $\tilde{\mathbf{y}}$ is evolved in parallel at initial radius $\delta_0 = 10^{-6}$ and renormalized every $K$ steps ($\tau = K \Delta t$):

$$
\lambda_{\max} \approx \frac{1}{N \tau} \sum_{j=1}^{N} \ln\!\left(\frac{\|\tilde{\mathbf{y}}_j - \mathbf{y}_j\|_2}{\delta_0}\right).
$$

## Local Development & Verification

```bash
npm install
npm test      # Runs Vitest math & conservation checks in Node
npm run build # Typechecks with tsc --noEmit and builds Vite bundle to dist/
npm run dev   # Starts local Vite dev server
```

## License

MIT License — Copyright (c) 2026 Mehmet Akif Ürey. See [LICENSE](./LICENSE).
