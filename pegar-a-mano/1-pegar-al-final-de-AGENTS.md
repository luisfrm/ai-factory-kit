<!-- ai-factory:start -->
## AI Factory

Este repositorio trabaja con la AI Factory (agentes `po`, `orchestrator`, `dev`, `dev-pro`, `reviewer`, `integrator`; skill `ai-factory`).

- Cómo funciona y cómo instalarla en otra PC: `.factory/README.md`.
- Comandos, ramas, rutas de riesgo y recursos compartidos: `.factory/profile.md`. No inventes comandos que no estén ahí o en `package.json`.
- Los agentes (`.opencode/agents/`) son genéricos: las reglas del proyecto van en este archivo y en los `AGENTS.md` de cada carpeta.
- Cada tarea vive en su rama: en el checkout principal (modo directo, por defecto) o en su worktree (modo paralelo, si lo pide el dueño). Lo pesado (suite completa, migraciones aplicadas, e2e) solo con los scripts del perfil, que fallan dentro de un worktree.
- Nadie hace merge salvo el dueño. Nadie empuja a ramas protegidas. Nadie lee secretos (`.env*`, `.dev.vars*`, claves).
- Quien implementa actualiza la documentación de lo que cambia, en el mismo commit.
- Memoria del proyecto: Engram (`.engram/config.json`). Nunca guardes secretos ni datos reales.
<!-- ai-factory:end -->
