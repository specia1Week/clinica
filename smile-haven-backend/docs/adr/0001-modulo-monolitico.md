# 0001. Monolito modular

Estado: aceptada.

Un solo repositorio y una sola base de datos, con tres procesos del mismo código: API, worker y scheduler.
Cada módulo es dueño de sus tablas y se comunica con los demás por su `index.ts` o por eventos del outbox.
Se separará un módulo en servicio propio solo si hay mediciones que lo justifiquen.
