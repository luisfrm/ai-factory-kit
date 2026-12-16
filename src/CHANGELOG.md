# Cambios

## 0.4.0
Desde 0.3.0:
- **Entrega:** el dev crea su propia PR cuando el orquestador se lo dice (tras la revisión y la verificación) y vigila el CI; arregla sus propios fallos (máx. 2 intentos). Cada PR incluye "Cómo revertir".
- **Instalador:** dos preguntas nuevas (`--entrega por-tarea|una-pr|sin-pr`, `--confirmar si|no`) que quedan en `.factory/profile.md`.
- **Orquestador:** ante un comentario o una duda no actúa: propone opciones y pregunta "¿Lo hago?". Solo registra decisiones explícitas del dueño.
- **Orquestador:** lee poco y concreto; cualquier investigación del código va a `explore`, y pasa el mapa de archivos al dev en el encargo.
- **Devs:** buscan con `glob`/`grep` partiendo del mapa del encargo; si no basta, piden `explore` al orquestador (un subagente no puede lanzar otro).
- **PO:** puede lanzar `explore` cuando hablas con él directamente.
- **Revisión:** desempate con la sesión del otro revisor; si sigue sin resolverse, te pregunta.
