DROP TABLE IF EXISTS public.items;
DROP TABLE IF EXISTS public.shoppingLists;
DROP TABLE IF EXISTS public.shoppingStores;
DROP TABLE IF EXISTS public.users;


CREATE TABLE users (
  username text PRIMARY KEY,
  password text NOT NULL
);

CREATE TABLE shoppingStores (
  id serial PRIMARY KEY,
  store_title text NOT NULL, 
  username text NOT NULL
);

--PRIMARY TABLE
CREATE TABLE shoppingLists (
  id serial PRIMARY KEY,
  list_title text DEFAULT CURRENT_TIMESTAMP,
  store_id int NOT NULL REFERENCES shoppingStores (id) ON DELETE CASCADE, 
  username text NOT NULL
);
--PRIMARY TABLE
CREATE TABLE items (
  id serial PRIMARY KEY,
  item_title text NOT NULL, 
  list_id int NOT NULL REFERENCES shoppingLists (id) ON DELETE CASCADE,
  username text NOT NULL
);