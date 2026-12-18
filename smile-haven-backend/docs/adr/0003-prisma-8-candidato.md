# 0003. Prisma 8 (candidato a versión)

Estado: abierta, revisar al salir la versión final.

Prisma 8 usa un archivo `contract.prisma` (primera línea `// use prisma-8`), no `schema.prisma`.
No existe `@prisma/client`: el código importa `db` desde `src/prisma/db.ts`. Se instala `prisma` y `@prisma/orm-postgres`.
Comandos: `npx prisma contract emit`, `npx prisma migration plan` y `npx prisma db migrate`.
Requiere Node 22.18 o superior y TypeScript 5.9 o superior.

Riesgos: la API puede cambiar entre candidatos. Fijar la versión exacta en `package.json` al instalar.
Hay que confirmar cómo expresar índices únicos parciales, CHECK y restricciones de exclusión.
