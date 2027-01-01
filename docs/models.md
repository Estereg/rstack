# Modelos y plataformas

Rstack selecciona el modelo para cada rol y delega la ejecución al cliente de agentes. Capy y Pi Roam reciben el ID que ofrece su proveedor. T3 Code selecciona un modelo por instancia desde su catálogo de agentes. Agent Notifications transporta mensajes y veredictos mediante MCP o CLI.

| Perfil | ID de origen | Implementación | Verifier y auditoría de UI | Architect |
| --- | --- | --- | --- | --- |
| `default` | Configuración histórica por rol | DeepSeek Flash | Opus 5.5 | Opus 5.5 |
| `haiku` | `claude-haiku-5-5` | low | medium | medium |
| `sonnet` | `claude-sonnet-5-6` | medium | high | high |
| `opus` | `claude-opus-5-5` | high | high | high |
| `opus-5-6` | `claude-opus-5-6` | high | high | high |
| `fable` | `claude-fable-5-2` | high | xhigh | xhigh |
| `helium` | `gemini-helium` | low | medium | medium |
| `neon` | `gemini-4-neon` | xhigh | xhigh | xhigh |
| `carbon` | `gemini-4-carbon` | high | high | high |

En Claude, Haiku favorece latencia, Sonnet sirve para cambios acotados y Opus 5.6 es la opción general para programación compleja. Fable 5.2 se reserva para tareas abiertas y largas. Anthropic describe Fable y Mythos 5.2 como configuraciones del mismo modelo con salvaguardas distintas. Rstack selecciona Fable como un modelo de Claude. Los resultados de Opus frente a Fable dependen de la tarea y el esfuerzo. Consultá la [guía de modelos de Claude](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) y los [benchmarks de Opus 5.6](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6).

En Gemini, Helium favorece velocidad, Neon combina capacidad y baja latencia en programación compleja y Carbon favorece la profundidad en problemas largos. Carbon admite `low`, `medium` y `high`. Neon también admite `xhigh`, y la API de Google ofrece `minimal` para Helium. El cliente anuncia los niveles que admite cada conexión. Consultá la [guía de modelos de Google](https://docs.cloud.google.com/gemini/platform/models/gemini/choosing-a-model).

## Selección

Copiá [el ejemplo](../config/models.example.json) a una ruta propia y exportá `RSTACK_MODELS_CONFIG` con la ruta absoluta. Los perfiles base vienen de [models.json](../config/models.json). El ejemplo combina Helium para implementar, Neon para revisar y Opus 5.6 para diseño. El perfil `opus` conserva el ID histórico de Opus 5.5. Para seleccionar un único perfil para todos los roles, usá `RSTACK_MODEL_PROFILE`. Para una sola invocación, pasá `--profile`, o `--model` para indicar el ID nativo y `--reasoning` para ajustar el esfuerzo. `--reasoning none` omite el nivel. Un ID nativo completo sin un esfuerzo explícito conserva el comportamiento del cliente.

```sh
node scripts/model.mjs --role verifier --harness t3-code --profile neon --catalog catalog.json
node scripts/model.mjs --role implementation --harness pi-roam --profile helium
node scripts/model.mjs --role architect --harness capy --profile opus
```

La salida entrega el ID y el nivel que usa esa plataforma. El rol `captain` acepta los mismos perfiles y usa el nivel de `architect` cuando el perfil no tiene uno propio. Su modelo de sesión también se puede elegir directamente en el cliente. `ui-auditor` hereda la configuración de `verifier` hasta que se le asigna una propia. Un modelo fuera del catálogo impide el lanzamiento y conserva la elección original.

### Capy y Pi Roam

Capy usa los IDs de su [catálogo](https://docs.capy.ai/models-and-pricing) con los prefijos `anthropic/` y `google/`. Los perfiles Fable y Neon usan `high` en Capy. Pi Roam usa los mismos IDs con sus [proveedores existentes](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/models.md). Si tu conexión publica otro ID, ajustá `targets.capy` o `targets.pi-roam` del perfil. Tanto el despacho de issues como `architect-setup.mjs --profile <perfil>` resuelven esa configuración. Un Architect existente conserva la sesión y su modelo. Un destino puede ser un ID o un objeto con `model_id`, `reasoning_modes` y `roles` cuando una plataforma ofrece otros niveles.

### T3 Code

El [adaptador de T3 Code](harness/t3-code.md) traduce el perfil del rol al formato `modelSelection`. Valida el modelo y el nivel contra la instancia elegida, admite la selección nativa en una conversación y conserva las credenciales en el cliente.

### Cursor y Claude Code

Cursor lee la configuración por rol de [setup-pstack](../skills/setup-pstack/SKILL.md). Confirmá los IDs exactos con la selección de modelos de tu sesión. Los perfiles de Claude y Gemini se pueden seleccionar para cualquier rol cuando el cliente anuncia ese modelo. Si aparecen estos IDs en tu sesión, una configuración que combina Claude y Gemini sería:

```text
feature, refactoring: gemini-4-neon-xhigh
swarm workers: gemini-helium-medium
arena runners: claude-fable-5-2-high, claude-opus-5-5-high-fast, gemini-4-neon-xhigh, gemini-helium-medium
```

El [adaptador de Claude Code](harness/claude-code.md) usa los modelos que admite su herramienta Agent. Una sesión de Gemini requiere un host que ejecute Gemini. El hook local de Claude Code solo registra los veredictos de sus subagentes nativos. Su modelo predeterminado es Opus. Los externos se verifican mediante el Captain y, si está configurado, el check de Pi Roam.

### Integraciones que reciben la selección del cliente

Codex y OpenCode reciben las skills y reglas vía [rulesync](../vps/README.md). Ejecutan el modelo de su sesión cuando siguen una skill. La lista de modelos, la autenticación y los parámetros de inferencia son responsabilidad de ese cliente. Rstack conserva el formato del encargo, la auditoría, el veredicto y los mensajes entre roles al cambiar de cliente. El sintetizador de voz de product-demo utiliza su propia API y su modelo de voz.
