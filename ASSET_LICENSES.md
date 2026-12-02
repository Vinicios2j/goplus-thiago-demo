# Licenças de ativos e dependências

| Ativo | Origem | Licença | Observação |
|---|---|---|---|
| Carro 3D | Modelado em código neste projeto (`src/scene/car.ts`) | Próprio do projeto | Superfície paramétrica, sem marca, logo ou forma de modelo real de montadora. Nenhum arquivo GLB/OBJ externo. |
| Escudo, piso, luzes da cena | Código próprio (`src/scene/hero-scene.ts`) | Próprio | |
| Ambiente de reflexo | `RoomEnvironment` dos exemplos do Three.js | MIT | Gerado em tempo de execução, sem HDR externo. |
| Pôster do hero (AVIF/WebP), imagem Open Graph | Renderizados da própria cena por `scripts/render-assets.mjs` | Próprio | |
| Ícones (segmentos, benefícios, UI), favicon, wordmark | Desenhados em SVG para este projeto | Próprio | Wordmark provisório, não é logo oficial. |
| Archivo (variável, eixo de largura) | @fontsource-variable/archivo 5.3.0 | SIL Open Font License 1.1 | Servida localmente. |
| Manrope (variável) | @fontsource-variable/manrope 5.3.0 | SIL Open Font License 1.1 | Servida localmente. |
| Three.js 0.187.0 | npm | MIT | |
| Técnica de revelação no scroll | Adaptada de `cavax-site/assets/js/lib/motion.js` | MIT (mesmo autor) | Só o padrão IntersectionObserver genérico; nenhum texto, marca, logo, analytics ou endpoint da CAVAX foi copiado. |

Ferramentas de desenvolvimento (não vão para o site): Vite (MIT), TypeScript (Apache-2.0), Vitest (MIT), Playwright (Apache-2.0), ESLint (MIT), typescript-eslint (MIT), sharp (Apache-2.0), jsdom (MIT), Lighthouse (Apache-2.0).

Marcas de terceiros: "Gol Plus", "WhatsApp" e "Instagram" pertencem aos seus titulares e aparecem só como referência nominal. Uso de "Gol Plus" depende de autorização (pendência no README).
