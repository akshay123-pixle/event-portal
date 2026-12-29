-- Event Portal: tables and demo data. Needs PostgreSQL 15 or later.
-- Load it into an empty database. README.md explains how, and where its photos go.
-- Demo logins: admin, priya and james, all with the password Demo@12345.
--
-- PostgreSQL database dump
--


-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: Role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."Role" AS ENUM (
    'USER',
    'ADMIN'
);


--
-- Name: SessionRevokedReason; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."SessionRevokedReason" AS ENUM (
    'LOGOUT',
    'REPLACED'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id uuid NOT NULL,
    name character varying(100) NOT NULL,
    parent_id uuid,
    created_at timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT categories_not_own_parent_check CHECK ((parent_id <> id))
);


--
-- Name: event_media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_media (
    id uuid NOT NULL,
    event_id uuid NOT NULL,
    storage_key character varying(255) NOT NULL,
    url character varying(1024) NOT NULL,
    mime_type character varying(50) NOT NULL,
    size_bytes integer NOT NULL,
    width integer NOT NULL,
    height integer NOT NULL,
    "position" smallint NOT NULL,
    CONSTRAINT event_media_position_check CHECK (("position" >= 0))
);


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id uuid NOT NULL,
    title character varying(150) NOT NULL,
    description text NOT NULL,
    category_id uuid NOT NULL,
    created_by uuid NOT NULL,
    publish_at timestamp(3) with time zone NOT NULL,
    deleted_at timestamp(3) with time zone,
    deleted_by uuid,
    created_at timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) with time zone NOT NULL,
    CONSTRAINT events_deleted_check CHECK (((deleted_at IS NULL) = (deleted_by IS NULL)))
);


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    token_hash character(64) NOT NULL,
    user_agent character varying(512),
    created_at timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    expires_at timestamp(3) with time zone NOT NULL,
    revoked_at timestamp(3) with time zone,
    revoked_reason public."SessionRevokedReason",
    CONSTRAINT sessions_revoked_check CHECK (((revoked_at IS NULL) = (revoked_reason IS NULL)))
);


--
-- Name: stored_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.stored_files (
    key character varying(255) NOT NULL,
    content bytea NOT NULL,
    created_at timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid NOT NULL,
    username character varying(50) NOT NULL,
    name character varying(100) NOT NULL,
    password_hash text NOT NULL,
    role public."Role" DEFAULT 'USER'::public."Role" NOT NULL,
    timezone character varying(64) DEFAULT 'UTC'::character varying NOT NULL,
    created_at timestamp(3) with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT users_username_lowercase_check CHECK (((username)::text = lower((username)::text)))
);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) VALUES ('51fe110d-aeb9-480f-88e7-bb9b134e2bc0', 'cea20bd41575488182a3b76b223c4dc10d94af2f6162bb4428821dcb7868f857', '2026-12-29 18:46:01.950323+00', '20261229000000_init', NULL, NULL, '2026-12-29 18:46:01.895204+00', 1);
INSERT INTO public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) VALUES ('29710ba2-dfe8-44a2-acf2-d6b1c8498711', 'a6f92131ed7a1b94bb2b52fae155b98f02dee874a488cafc1c0f44adf479c1c4', '2026-12-29 19:38:32.876263+00', '20261230000000_stored_files', NULL, NULL, '2026-12-29 19:38:32.865024+00', 1);


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-ac8b-77d6-b1a2-c274b60255b9', 'Industry', NULL, '2026-12-29 18:46:02.635+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-ac8f-7065-b683-093792c9e414', 'Ports', '01a2c31f-ac8b-77d6-b1a2-c274b60255b9', '2026-12-29 18:46:02.639+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-ac93-7784-88fc-3d6e0367816e', 'Logistics', '01a2c31f-ac8f-7065-b683-093792c9e414', '2026-12-29 18:46:02.643+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-ac96-724c-8c49-69fd649f0d93', 'Trade', '01a2c31f-ac8f-7065-b683-093792c9e414', '2026-12-29 18:46:02.646+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-ac99-7141-9218-4b2c200825be', 'Culture', NULL, '2026-12-29 18:46:02.65+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-ac9c-73fe-8228-14559f80daf3', 'Workshops', '01a2c31f-ac99-7141-9218-4b2c200825be', '2026-12-29 18:46:02.652+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-ac9e-762f-abf7-e89feb7a57c4', 'Crafts', '01a2c31f-ac9c-73fe-8228-14559f80daf3', '2026-12-29 18:46:02.654+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-aca0-7274-b66a-7acddee0696d', 'Photography', '01a2c31f-ac9c-73fe-8228-14559f80daf3', '2026-12-29 18:46:02.656+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-aca2-7411-a9d9-16d6e99bf268', 'Food', '01a2c31f-ac99-7141-9218-4b2c200825be', '2026-12-29 18:46:02.658+00');
INSERT INTO public.categories (id, name, parent_id, created_at) VALUES ('01a2c31f-aca4-76ee-86f6-ccfb74e91a96', 'Markets', '01a2c31f-aca2-7411-a9d9-16d6e99bf268', '2026-12-29 18:46:02.66+00');


--
-- Data for Name: event_media; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-ae5e-73fe-8033-ea5322904944', '01a2c31f-ae5d-709c-b14e-d6c917ff0e82', 'c98b53bd-4f92-4a70-ace7-27c8720af6ce.webp', '/uploads/c98b53bd-4f92-4a70-ace7-27c8720af6ce.webp', 'image/webp', 303832, 1800, 1200, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-ae5e-73fe-8033-eef4e3b05e6c', '01a2c31f-ae5d-709c-b14e-d6c917ff0e82', '7cfbbcd8-8d16-468e-87d2-4870005a4940.webp', '/uploads/7cfbbcd8-8d16-468e-87d2-4870005a4940.webp', 'image/webp', 466708, 1800, 1200, 1);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-ae5e-73fe-8033-f39ff7ecc930', '01a2c31f-ae5d-709c-b14e-d6c917ff0e82', '235aa88d-f393-4f81-a518-15cf24370a26.webp', '/uploads/235aa88d-f393-4f81-a518-15cf24370a26.webp', 'image/webp', 381700, 1800, 1200, 2);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-af64-70c9-b4aa-c645244866fa', '01a2c31f-af62-741e-b313-a1cef2e8fb93', '414f3434-5aba-4f1f-9fd0-2380e158ea77.webp', '/uploads/414f3434-5aba-4f1f-9fd0-2380e158ea77.webp', 'image/webp', 173150, 1800, 1200, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b0c2-706d-a698-168bf4a3fd3d', '01a2c31f-b0c0-7442-9fd8-e336e40ba7d8', '85fc8753-8ff0-4636-b0be-356e4fe05499.webp', '/uploads/85fc8753-8ff0-4636-b0be-356e4fe05499.webp', 'image/webp', 259988, 1800, 1223, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b214-7319-807e-b9b46bf86651', '01a2c31f-b213-730c-8309-a7461d9a034c', '02e6e8a2-67ed-4334-baa2-22f05b6db467.webp', '/uploads/02e6e8a2-67ed-4334-baa2-22f05b6db467.webp', 'image/webp', 187092, 1800, 1339, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b214-7319-807e-bd8e39a64427', '01a2c31f-b213-730c-8309-a7461d9a034c', '41510fa3-f4e9-4dd0-bc53-439c83fa97f8.webp', '/uploads/41510fa3-f4e9-4dd0-bc53-439c83fa97f8.webp', 'image/webp', 279548, 1800, 1200, 1);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b336-75ff-9697-cf26a1b18c23', '01a2c31f-b335-70c2-a078-5fc2c820610f', '0013f3a9-0d85-44b7-a49f-30b4a33f1522.webp', '/uploads/0013f3a9-0d85-44b7-a49f-30b4a33f1522.webp', 'image/webp', 160360, 1800, 1200, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b466-753d-9e9c-f49bbe9689d3', '01a2c31f-b464-74df-b69e-7930ef21cacd', '1ff38368-e305-49bf-a377-c5fc7221d6d3.webp', '/uploads/1ff38368-e305-49bf-a377-c5fc7221d6d3.webp', 'image/webp', 311790, 1800, 1012, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b55f-73a6-a098-64be38fce446', '01a2c31f-b55e-760d-bad0-e1121531f8a4', '6e040562-f734-4d9e-beef-92f200271c88.webp', '/uploads/6e040562-f734-4d9e-beef-92f200271c88.webp', 'image/webp', 223346, 1800, 1012, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b6bd-769a-b530-435b1af55f2f', '01a2c31f-b6bb-764e-ba78-ad2f733da452', '21d22c58-69d4-486c-99ed-2214e0505c3e.webp', '/uploads/21d22c58-69d4-486c-99ed-2214e0505c3e.webp', 'image/webp', 466708, 1800, 1200, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b764-74c1-a800-ee50b6feff22', '01a2c31f-b763-7068-a3d8-dac1f76c0539', 'df74d9b9-5701-4015-ae04-8e65b784aa83.webp', '/uploads/df74d9b9-5701-4015-ae04-8e65b784aa83.webp', 'image/webp', 35024, 1800, 1200, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b875-7407-9aa9-0beeac3f0513', '01a2c31f-b874-73c9-a446-299880079cd6', '61c647f8-3830-4f1c-96b3-15aca63dbdc2.webp', '/uploads/61c647f8-3830-4f1c-96b3-15aca63dbdc2.webp', 'image/webp', 114076, 1800, 1352, 0);
INSERT INTO public.event_media (id, event_id, storage_key, url, mime_type, size_bytes, width, height, "position") VALUES ('01a2c31f-b9c4-7059-85e9-b322bb4be4f6', '01a2c31f-b9c3-750b-b381-3c52e124a0cb', '636cc03c-1706-4ae4-a35e-ff1f5554f526.webp', '/uploads/636cc03c-1706-4ae4-a35e-ff1f5554f526.webp', 'image/webp', 381700, 1800, 1200, 0);


--
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-ae5d-709c-b14e-d6c917ff0e82', 'Open day at the container port', 'Walk the yard with the people who run it. See how a ship is unloaded, follow one container from the quay to the gate, and ride up to a crane cab for the view.

Wear closed shoes. Helmets and vests are provided.', '01a2c31f-ac93-7784-88fc-3d6e0367816e', '01a2c31f-ac7c-75d8-87af-9a2552b29a88', '2026-12-29 16:36:02.665+00', NULL, NULL, '2026-12-29 18:46:03.101+00', '2026-12-29 18:46:03.101+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-af62-741e-b313-a1cef2e8fb93', 'Wood-fired supper club', 'One oven, one long table and a menu that depends on the morning market. The kitchen is open, so bring questions.', '01a2c31f-aca2-7411-a9d9-16d6e99bf268', '01a2c31f-ac7e-7541-9900-d6cad085a694', '2026-12-29 09:21:03.107+00', NULL, NULL, '2026-12-29 18:46:03.362+00', '2026-12-29 18:46:03.362+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b0c0-7442-9fd8-e336e40ba7d8', 'A ship out of water', 'Dry docks are drained only a few times a year. Join a guided walk along the dock floor and stand under a hull that normally sits nine metres below the surface.', '01a2c31f-ac93-7784-88fc-3d6e0367816e', '01a2c31f-ac7c-75d8-87af-9a2552b29a88', '2026-12-28 14:46:03.368+00', NULL, NULL, '2026-12-29 18:46:03.712+00', '2026-12-29 18:46:03.712+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b213-730c-8309-a7461d9a034c', 'Timber framing for beginners', 'Two days, hand tools only. You will mark, cut and fit a joint that holds without a single nail.', '01a2c31f-ac9e-762f-abf7-e89feb7a57c4', '01a2c31f-ac7e-7541-9900-d6cad085a694', '2026-12-27 15:31:03.717+00', NULL, NULL, '2026-12-29 18:46:04.051+00', '2026-12-29 18:46:04.051+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b335-70c2-a078-5fc2c820610f', 'Winter flower market', 'Growers sell direct from seven in the morning. Chrysanthemums and dahlias are at their best this week.', '01a2c31f-aca4-76ee-86f6-ccfb74e91a96', '01a2c31f-ac7c-75d8-87af-9a2552b29a88', '2026-12-26 12:46:04.059+00', NULL, NULL, '2026-12-29 18:46:04.341+00', '2026-12-29 18:46:04.341+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b464-74df-b69e-7930ef21cacd', 'Sourdough Saturday', 'Six bakers, one square and more bread than anyone can carry home. Taste first, then choose.', '01a2c31f-aca4-76ee-86f6-ccfb74e91a96', '01a2c31f-ac7e-7541-9900-d6cad085a694', '2026-12-25 16:06:04.345+00', NULL, NULL, '2026-12-29 18:46:04.644+00', '2026-12-29 18:46:04.644+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b55e-760d-bad0-e1121531f8a4', 'Harbour photography from above', 'Learn to plan a safe drone flight near water, then compare results over coffee. Bring your own drone and licence.', '01a2c31f-aca0-7274-b66a-7acddee0696d', '01a2c31f-ac7c-75d8-87af-9a2552b29a88', '2026-12-23 13:46:04.65+00', NULL, NULL, '2026-12-29 18:46:04.894+00', '2026-12-29 18:46:04.894+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b9c3-750b-b381-3c52e124a0cb', 'Container yard walk', 'A guided walk between the stacks, from the main gate to the cranes on the quay.', '01a2c31f-ac93-7784-88fc-3d6e0367816e', '01a2c31f-ac7c-75d8-87af-9a2552b29a88', '2026-12-21 18:46:05.688+00', '2026-12-29 18:46:05.688+00', '01a2c31f-ac7c-75d8-87af-9a2552b29a88', '2026-12-29 18:46:06.019+00', '2026-12-29 18:46:06.019+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b6bb-764e-ba78-ad2f733da452', 'Night shift at the terminal', 'The port never closes. Spend an evening in the control room as three ships arrive within an hour of each other.', '01a2c31f-ac93-7784-88fc-3d6e0367816e', '01a2c31f-ac7c-75d8-87af-9a2552b29a88', '2027-01-28 22:06:04.898+00', NULL, NULL, '2026-12-29 18:46:05.243+00', '2026-12-29 18:46:05.243+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b763-7068-a3d8-dac1f76c0539', 'Export paperwork clinic', 'Bring a real shipment and leave with the right documents. Customs specialists answer questions one to one.', '01a2c31f-ac96-724c-8c49-69fd649f0d93', '01a2c31f-ac61-7099-b637-314e2bea076e', '2027-01-29 20:46:05.248+00', NULL, NULL, '2026-12-29 18:46:05.411+00', '2026-12-29 18:46:05.411+00');
INSERT INTO public.events (id, title, description, category_id, created_by, publish_at, deleted_at, deleted_by, created_at, updated_at) VALUES ('01a2c31f-b874-73c9-a446-299880079cd6', 'First day at the forge', 'Heat, hammer and make your first hook. Small group, so everyone gets an anvil.', '01a2c31f-ac9e-762f-abf7-e89feb7a57c4', '01a2c31f-ac7e-7541-9900-d6cad085a694', '2027-01-30 23:46:05.419+00', NULL, NULL, '2026-12-29 18:46:05.684+00', '2026-12-29 18:46:05.684+00');


--
-- Data for Name: stored_files; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.users (id, username, name, password_hash, role, timezone, created_at) VALUES ('01a2c31f-ac61-7099-b637-314e2bea076e', 'admin', 'Portal Admin', '$argon2id$v=19$m=19456,t=2,p=1$r4bym1ahskqktaW5Eca6Ug$o743Veb11tDWTETyRNIOmsWaMpxVTzTGQds67r5BROs', 'ADMIN', 'Asia/Kolkata', '2026-12-29 18:46:02.595+00');
INSERT INTO public.users (id, username, name, password_hash, role, timezone, created_at) VALUES ('01a2c31f-ac7c-75d8-87af-9a2552b29a88', 'priya', 'Priya Sharma', '$argon2id$v=19$m=19456,t=2,p=1$r4bym1ahskqktaW5Eca6Ug$o743Veb11tDWTETyRNIOmsWaMpxVTzTGQds67r5BROs', 'USER', 'Asia/Kolkata', '2026-12-29 18:46:02.62+00');
INSERT INTO public.users (id, username, name, password_hash, role, timezone, created_at) VALUES ('01a2c31f-ac7e-7541-9900-d6cad085a694', 'james', 'James Carter', '$argon2id$v=19$m=19456,t=2,p=1$r4bym1ahskqktaW5Eca6Ug$o743Veb11tDWTETyRNIOmsWaMpxVTzTGQds67r5BROs', 'USER', 'Europe/London', '2026-12-29 18:46:02.622+00');


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: event_media event_media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_media
    ADD CONSTRAINT event_media_pkey PRIMARY KEY (id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: stored_files stored_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.stored_files
    ADD CONSTRAINT stored_files_pkey PRIMARY KEY (key);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: categories_unique_sibling_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX categories_unique_sibling_name ON public.categories USING btree (parent_id, lower((name)::text)) NULLS NOT DISTINCT;


--
-- Name: event_media_event_id_position_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX event_media_event_id_position_key ON public.event_media USING btree (event_id, "position");


--
-- Name: event_media_storage_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX event_media_storage_key_key ON public.event_media USING btree (storage_key);


--
-- Name: events_category_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX events_category_id_idx ON public.events USING btree (category_id);


--
-- Name: events_created_by_publish_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX events_created_by_publish_at_idx ON public.events USING btree (created_by, publish_at);


--
-- Name: events_public_list; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX events_public_list ON public.events USING btree (publish_at DESC, id DESC) WHERE (deleted_at IS NULL);


--
-- Name: sessions_one_active_per_user; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX sessions_one_active_per_user ON public.sessions USING btree (user_id) WHERE (revoked_at IS NULL);


--
-- Name: sessions_token_hash_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX sessions_token_hash_key ON public.sessions USING btree (token_hash);


--
-- Name: users_username_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_username_key ON public.users USING btree (username);


--
-- Name: categories categories_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.categories(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: event_media event_media_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_media
    ADD CONSTRAINT event_media_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: events events_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: events events_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: events events_deleted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_deleted_by_fkey FOREIGN KEY (deleted_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: sessions sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


