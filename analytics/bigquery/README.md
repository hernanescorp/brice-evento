# Miriart Studio — estadísticas en BigQuery

## Conexión inicial (cuenta del estudio)

1. Abre [Google Cloud](https://console.cloud.google.com/) con la cuenta del estudio. Crea un proyecto dedicado con un ID disponible, por ejemplo `miriart-analytics`, y habilita la API de BigQuery.
2. Vincula una cuenta de facturación a ese proyecto si quieres guardar el histórico y programar las consultas. BigQuery Sandbox permite probar la exportación diaria, pero expira las tablas a los 60 días y no admite las operaciones de actualización necesarias para este script.
3. En [Google Analytics](https://analytics.google.com/), selecciona la propiedad Miriart Studio (etiqueta `G-1FZWVCH353`). Abre **Administrar → Vinculaciones con otros productos → Vinculaciones con BigQuery → Vincular**. Selecciona el proyecto y la ubicación multirregional **EU**. Activa la exportación diaria.
4. Espera a que aparezca el conjunto de datos `analytics_<ID de propiedad>` y al menos una tabla `events_YYYYMMDD`. La exportación puede comenzar dentro de las 24 horas siguientes a la vinculación. El ID numérico que aparece en el nombre del conjunto de datos es el ID de propiedad GA4, distinto del ID de flujo y del identificador de medición.

Guía oficial de [vinculación de GA4 con BigQuery](https://support.google.com/analytics/answer/9823238?hl=es).

## Transformación y planificación

Abre el editor SQL de BigQuery dentro del proyecto del estudio. Selecciona la ubicación de procesamiento EU. Copia [refresh.sql](refresh.sql) y sustituye `analytics_PROPERTY_ID` por el conjunto de datos que haya generado GA4. Ejecuta el script y comprueba las tablas que crea. Hazlo después de que llegue la primera exportación.

Programa el mismo script una vez al día, por ejemplo a las 20:00 en la zona horaria Europe/Madrid (ajusta la programación si la consola muestra UTC). Para un histórico inicial superior a cuatro días aumenta temporalmente `lookback_days` al intervalo que necesites, hasta 366 días. Restablece el valor 4 en la consulta programada. Google puede completar eventos tardíos durante los tres días siguientes; el script recalcula los últimos cuatro días y reemplaza solo las fechas con exportación disponible.

| Capa | Tablas |
|---|---|
| Bronze | `analytics_<ID de propiedad>.events_*`, generadas por GA4 |
| Silver | `miriart_silver.events`, normalización y claves seudónimas de sesión, con particiones de 90 días |
| Gold | `miriart_gold.daily_summary`, `daily_pages` y `daily_sources`, métricas agregadas y particionadas por fecha |

El origen y el destino deben permanecer en EU. Las ejecuciones sucesivas son idempotentes para las fechas que se vuelven a procesar. El script utiliza únicamente eventos de medición cuyo campo `privacy_info.analytics_storage` es `Yes`.

## Dashboard en Data Studio (Looker Studio)

Entra con la cuenta del estudio en [Looker Studio](https://lookerstudio.google.com/). Crea un informe y conecta las tres tablas Gold usando el conector de BigQuery. Selecciona `day` como dimensión de fecha.

- Resumen con las métricas `page_views`, `session_starts` y `leads` de `daily_summary`, y gráfico diario con estas series.
- Tabla de páginas con `page_path` y suma de `page_views` de `daily_pages`.
- Tabla de procedencia con `source`, `medium`, suma de sesiones con actividad y consultas de `daily_sources`.
- Tasa de conversión de sesiones-día como campo calculado en el informe usando `SUM(sessions_with_lead) / SUM(sessions_with_activity)`; formatea el resultado como porcentaje. En un día aislado puedes usar `conversion_rate`.

Una sesión con actividad en dos fechas cuenta en ambas. La suma de sesiones con actividad de varios días representa sesiones-día. Para nuevas sesiones durante un intervalo, usa `session_starts`. Los datos de exportación son los eventos observados con permiso de medición, por lo que pueden diferir de las métricas modeladas de la interfaz de Analytics. El evento `generate_lead` representa consultas web confirmadas por la API; las consultas sin permiso de medición y los correos directos quedan fuera de ese contador.

Comparte el informe con la cuenta del estudio o con usuarios expresamente autorizados. Mantén el acceso a Bronze y Silver limitado a administradores y personal técnico que lo necesite.

## Control de costes y datos

- Utiliza procesamiento bajo demanda, exportación diaria y consultas sobre particiones limitadas por fecha. Consulta las cuotas gratuitas y configura un presupuesto con alertas y cuotas de consultas en el proyecto. Las alertas de presupuesto avisan del gasto y las cuotas de consultas pueden limitarlo.
- Antes de ponerlo en funcionamiento, acuerda el período de retención de Bronze y Gold con la responsable del estudio y comprueba la política de privacidad. Configura la expiración de las tablas diarias de Bronze conforme al plazo acordado. La capa Silver tiene una retención de 90 días. La capa Gold contiene solo agregados.
- No copies los datos de contacto de Azure Table Storage a este conjunto de datos. Una futura integración puede usar recuentos diarios agregados para comparar con las consultas de GA4.
- Si se necesita Databricks, crea una conexión BigQuery de solo lectura y limita el catálogo externo a las tablas Gold. Materializa en Delta cuando exista una necesidad concreta de procesar esos datos dentro de Databricks.

Referencias: [precios de BigQuery](https://cloud.google.com/bigquery/pricing), [esquema GA4](https://support.google.com/analytics/answer/7029846?hl=es), [consultas programadas](https://cloud.google.com/bigquery/docs/scheduling-queries), [federación en Azure Databricks](https://learn.microsoft.com/en-us/azure/databricks/query-federation/bigquery).
