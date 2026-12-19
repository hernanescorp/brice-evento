-- Ejecutar en el proyecto de Google Cloud de Miriart Studio, en ubicación EU.
-- Sustituir PROPERTY_ID por el ID numérico de propiedad de GA4.
DECLARE source_dataset STRING DEFAULT 'analytics_PROPERTY_ID';
DECLARE lookback_days INT64 DEFAULT 4;
DECLARE last_day DATE DEFAULT DATE_SUB(CURRENT_DATE('Europe/Madrid'), INTERVAL 1 DAY);
DECLARE first_day DATE DEFAULT DATE_SUB(last_day, INTERVAL (lookback_days - 1) DAY);

ASSERT REGEXP_CONTAINS(source_dataset, r'^analytics_[0-9]+$')
  AS 'Sustituye PROPERTY_ID por el ID numérico de la propiedad de Analytics.';
ASSERT lookback_days BETWEEN 1 AND 366 AS 'Selecciona entre 1 y 366 días.';

-- Bronze: se reutilizan las tablas diarias creadas por la exportación nativa.
-- Solo se refrescan fechas que tienen una tabla exportada. Una exportación
-- retrasada no debe borrar una partición que ya existía.
EXECUTE IMMEDIATE FORMAT("""
  CREATE TEMP TABLE exported_days AS
  SELECT PARSE_DATE('%%Y%%m%%d', SUBSTR(table_name, 8)) AS day
  FROM `%s.%s.INFORMATION_SCHEMA.TABLES`
  WHERE table_type = 'BASE TABLE'
    AND REGEXP_CONTAINS(table_name, r'^events_[0-9]{8}$')
    AND table_name BETWEEN @first_table AND @last_table
""", @@project_id, source_dataset)
USING CONCAT('events_', FORMAT_DATE('%Y%m%d', first_day)) AS first_table,
      CONCAT('events_', FORMAT_DATE('%Y%m%d', last_day)) AS last_table;

ASSERT (SELECT COUNT(*) > 0 FROM exported_days)
  AS 'Todavía no hay tablas diarias de GA4 en el intervalo seleccionado.';

-- Silver: se conserva únicamente lo necesario para las métricas.
-- La clave de sesión combina ID seudónimo y ga_session_id; no se guarda
-- el ID de visitante, la URL completa, ni el referrer original en Silver.
EXECUTE IMMEDIATE FORMAT("""
  CREATE TEMP TABLE incoming AS
  WITH selected AS (
    SELECT
      PARSE_DATE('%%Y%%m%%d', _TABLE_SUFFIX) AS day,
      TIMESTAMP_MICROS(event_timestamp) AS event_time,
      event_name,
      user_pseudo_id,
      (SELECT p.value.int_value FROM UNNEST(event_params) AS p
       WHERE p.key = 'ga_session_id' LIMIT 1) AS session_id,
      (SELECT p.value.string_value FROM UNNEST(event_params) AS p
       WHERE p.key = 'page_location' LIMIT 1) AS page_location,
      COALESCE(
        NULLIF(session_traffic_source_last_click.cross_channel_campaign.source, ''),
        NULLIF(session_traffic_source_last_click.manual_campaign.source, '')
      ) AS source,
      COALESCE(
        NULLIF(session_traffic_source_last_click.cross_channel_campaign.medium, ''),
        NULLIF(session_traffic_source_last_click.manual_campaign.medium, '')
      ) AS medium
    FROM `%s.%s.events_*`
    WHERE _TABLE_SUFFIX BETWEEN @first_suffix AND @last_suffix
      AND REGEXP_CONTAINS(_TABLE_SUFFIX, r'^[0-9]{8}$')
      AND event_name IN ('page_view', 'session_start', 'generate_lead')
      AND privacy_info.analytics_storage = 'Yes'
  ),
  paths AS (
    SELECT *,
      CASE
        WHEN page_location IS NULL THEN '(sin página)'
        ELSE COALESCE(REGEXP_EXTRACT(page_location, r'^https?://[^/]+(/[^?#]*)'), '/')
      END AS path
    FROM selected
  )
  SELECT
    day, event_time, event_name,
    IF(user_pseudo_id IS NULL OR session_id IS NULL, NULL,
      TO_HEX(SHA256(CONCAT(user_pseudo_id, ':', CAST(session_id AS STRING))))) AS session_key,
    IF(path IN ('/', '/servicios', '/encargos', '/obras', '/sobre-mi',
                '/contacto', '/aviso-legal', '/privacidad', '/cookies'),
       path, '(otra)') AS page_path,
    source,
    medium
  FROM paths
""", @@project_id, source_dataset)
USING FORMAT_DATE('%Y%m%d', first_day) AS first_suffix,
      FORMAT_DATE('%Y%m%d', last_day) AS last_suffix;

CREATE SCHEMA IF NOT EXISTS miriart_silver OPTIONS(location = 'EU');
CREATE SCHEMA IF NOT EXISTS miriart_gold OPTIONS(location = 'EU');

CREATE TABLE IF NOT EXISTS miriart_silver.events (
  day DATE,
  event_time TIMESTAMP,
  event_name STRING,
  session_key STRING,
  page_path STRING,
  source STRING,
  medium STRING
)
PARTITION BY day
OPTIONS(partition_expiration_days = 90, require_partition_filter = true);

CREATE TABLE IF NOT EXISTS miriart_gold.daily_summary (
  day DATE,
  page_views INT64,
  sessions_with_activity INT64,
  session_starts INT64,
  leads INT64,
  sessions_with_lead INT64,
  conversion_rate FLOAT64
)
PARTITION BY day;

CREATE TABLE IF NOT EXISTS miriart_gold.daily_pages (
  day DATE,
  page_path STRING,
  page_views INT64,
  leads INT64
)
PARTITION BY day;

CREATE TABLE IF NOT EXISTS miriart_gold.daily_sources (
  day DATE,
  source STRING,
  medium STRING,
  sessions_with_activity INT64,
  page_views INT64,
  leads INT64
)
PARTITION BY day;

-- Un único origen temporal y una transacción permiten repetir un día sin
-- duplicar filas ni dejar las capas Silver y Gold a mitad de actualizar.
BEGIN TRANSACTION;

DELETE FROM miriart_silver.events
WHERE day BETWEEN first_day AND last_day AND day IN (SELECT day FROM exported_days);
INSERT INTO miriart_silver.events
  (day, event_time, event_name, session_key, page_path, source, medium)
SELECT day, event_time, event_name, session_key, page_path, source, medium
FROM incoming
WHERE day >= DATE_SUB(CURRENT_DATE('Europe/Madrid'), INTERVAL 89 DAY);

DELETE FROM miriart_gold.daily_summary
WHERE day BETWEEN first_day AND last_day AND day IN (SELECT day FROM exported_days);
INSERT INTO miriart_gold.daily_summary
SELECT
  d.day,
  COUNTIF(e.event_name = 'page_view'),
  COUNT(DISTINCT e.session_key),
  COUNTIF(e.event_name = 'session_start'),
  COUNTIF(e.event_name = 'generate_lead'),
  COUNT(DISTINCT IF(e.event_name = 'generate_lead', e.session_key, NULL)),
  SAFE_DIVIDE(
    COUNT(DISTINCT IF(e.event_name = 'generate_lead', e.session_key, NULL)),
    COUNT(DISTINCT e.session_key)
  )
FROM exported_days AS d
LEFT JOIN incoming AS e ON e.day = d.day
GROUP BY d.day;

DELETE FROM miriart_gold.daily_pages
WHERE day BETWEEN first_day AND last_day AND day IN (SELECT day FROM exported_days);
INSERT INTO miriart_gold.daily_pages
SELECT day, page_path,
  COUNTIF(event_name = 'page_view'),
  COUNTIF(event_name = 'generate_lead')
FROM incoming
WHERE event_name IN ('page_view', 'generate_lead')
GROUP BY day, page_path;

DELETE FROM miriart_gold.daily_sources
WHERE day BETWEEN first_day AND last_day AND day IN (SELECT day FROM exported_days);
INSERT INTO miriart_gold.daily_sources
WITH sessions AS (
  -- La atribución se resuelve una vez por sesión y día, evitando contar
  -- una sesión varias veces por sus diferentes eventos.
  SELECT day, session_key,
    ARRAY_AGG(STRUCT(source, medium)
      ORDER BY IF(source IS NULL AND medium IS NULL, 1, 0), event_time
      LIMIT 1)[OFFSET(0)] AS attribution,
    COUNTIF(event_name = 'page_view') AS page_views,
    COUNTIF(event_name = 'generate_lead') AS leads
  FROM incoming
  GROUP BY day, session_key
)
SELECT day,
  IF(session_key IS NULL, '(sin sesión)', COALESCE(attribution.source, '(sin atribución)')) AS source,
  IF(session_key IS NULL, '(sin sesión)', COALESCE(attribution.medium, '(sin atribución)')) AS medium,
  COUNTIF(session_key IS NOT NULL),
  SUM(page_views),
  SUM(leads)
FROM sessions
GROUP BY day, source, medium;

COMMIT TRANSACTION;
