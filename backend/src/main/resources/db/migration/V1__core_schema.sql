-- War Atlas: ядро мира.
-- Все, что меняется во времени, имеет valid_from / valid_to.
-- Мир на дату T = записи, действующие на T, плюс события до T.

CREATE EXTENSION IF NOT EXISTS postgis;

-- Мейстеры: источники. Каждое число и событие ссылается сюда.
CREATE TABLE source (
    id            BIGSERIAL PRIMARY KEY,
    url           TEXT        NOT NULL UNIQUE,
    publisher     TEXT        NOT NULL,
    title         TEXT,
    published_at  DATE,
    tier          SMALLINT    NOT NULL DEFAULT 1 CHECK (tier IN (1, 2)),  -- 1 первичный, 2 навигация (Wikipedia и т.п.)
    archived_uri  TEXT,                                                    -- наша копия в хранилище
    sha256        TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Дома и лорды: государства, блоки, организации, люди.
CREATE TABLE actor (
    id          TEXT PRIMARY KEY,                     -- 'RUS', 'UKR', 'putin'
    type        TEXT NOT NULL CHECK (type IN ('state', 'bloc', 'org', 'person')),
    name_uk     TEXT NOT NULL,
    code        TEXT,                                 -- надпись на гербе: 'РФ', 'UA'
    color       TEXT,                                 -- цвет герба
    motto_uk    TEXT,                                 -- девиз дома, оценочное суждение
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Роли лордов с датами. «Бывший президент» в неправильном году невозможен по построению.
CREATE TABLE actor_role (
    id          BIGSERIAL PRIMARY KEY,
    person_id   TEXT NOT NULL REFERENCES actor(id),
    org_id      TEXT NOT NULL REFERENCES actor(id),
    role_uk     TEXT NOT NULL,
    valid_from  DATE NOT NULL,
    valid_to    DATE,                                 -- NULL значит «по сей день»
    source_id   BIGINT REFERENCES source(id),
    CHECK (valid_to IS NULL OR valid_to > valid_from)
);
CREATE INDEX idx_actor_role_org ON actor_role (org_id, valid_from);

-- Знамена: союзы, партнерства, войны, соглашения.
CREATE TABLE relation (
    id          BIGSERIAL PRIMARY KEY,
    actor_a     TEXT NOT NULL REFERENCES actor(id),
    actor_b     TEXT NOT NULL REFERENCES actor(id),
    kind        TEXT NOT NULL CHECK (kind IN ('alliance', 'partnership', 'agreement', 'war', 'neutral', 'trade')),
    label_uk    TEXT NOT NULL,
    valid_from  DATE NOT NULL,
    valid_to    DATE,
    source_id   BIGINT REFERENCES source(id),
    CHECK (actor_a <> actor_b),
    CHECK (valid_to IS NULL OR valid_to > valid_from)
);
CREATE INDEX idx_relation_valid ON relation (valid_from, valid_to);

-- Хроника: события, которые меняют мир.
CREATE TABLE event (
    id              BIGSERIAL PRIMARY KEY,
    event_date      DATE NOT NULL,
    date_precision  TEXT NOT NULL DEFAULT 'day' CHECK (date_precision IN ('day', 'month', 'year')),
    title_uk        TEXT NOT NULL,
    summary_uk      TEXT,
    type            TEXT NOT NULL CHECK (type IN ('strike', 'diplomacy', 'sanctions', 'economy', 'statement', 'politics')),
    geom            GEOGRAPHY(Point, 4326),
    status          TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'rejected')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_event_date ON event (event_date);
CREATE INDEX idx_event_geom ON event USING GIST (geom);

CREATE TABLE event_actor (
    event_id  BIGINT NOT NULL REFERENCES event(id) ON DELETE CASCADE,
    actor_id  TEXT   NOT NULL REFERENCES actor(id),
    role      TEXT   NOT NULL CHECK (role IN ('initiator', 'target', 'participant')),
    PRIMARY KEY (event_id, actor_id, role)
);

CREATE TABLE event_source (
    event_id   BIGINT NOT NULL REFERENCES event(id) ON DELETE CASCADE,
    source_id  BIGINT NOT NULL REFERENCES source(id),
    PRIMARY KEY (event_id, source_id)
);

-- Казна: временные ряды.
CREATE TABLE metric (
    id            BIGSERIAL PRIMARY KEY,
    series        TEXT    NOT NULL,                   -- 'rus.fossil_export_revenue'
    actor_id      TEXT    REFERENCES actor(id),
    period_start  DATE    NOT NULL,
    period_end    DATE    NOT NULL,
    value         NUMERIC NOT NULL,
    unit          TEXT    NOT NULL,                   -- 'EUR_mln_per_day', 'RUB_trln', 'percent'
    source_id     BIGINT  NOT NULL REFERENCES source(id),
    note_uk       TEXT
);
CREATE INDEX idx_metric_series ON metric (series, period_start);

-- Каждое утверждение с дословной цитатой из источника.
CREATE TABLE claim (
    id            BIGSERIAL PRIMARY KEY,
    subject_type  TEXT   NOT NULL,                    -- 'event', 'metric', 'relation'
    subject_id    TEXT   NOT NULL,
    field         TEXT   NOT NULL,
    value         TEXT   NOT NULL,
    source_id     BIGINT NOT NULL REFERENCES source(id),
    quote         TEXT                                -- дословно, на языке источника
);

-- Журнал изменений: откат и таймлайн правок.
CREATE TABLE event_log (
    id         BIGSERIAL PRIMARY KEY,
    at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    entity     TEXT  NOT NULL,
    entity_id  TEXT  NOT NULL,
    op         TEXT  NOT NULL CHECK (op IN ('insert', 'update', 'delete', 'publish', 'reject')),
    payload    JSONB,
    by_whom    TEXT  NOT NULL DEFAULT 'system'
);
