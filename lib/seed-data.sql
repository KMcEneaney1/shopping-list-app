INSERT INTO shoppingStores (store_title, username) VALUES ('Trader Joes', 'developer');
INSERT INTO shoppingStores (store_title, username) VALUES  ('Trader Joes', 'admin');
INSERT INTO shoppingStores (store_title, username) VALUES ('Home Depot', 'admin');
INSERT INTO shoppingStores (store_title, username) VALUES ('Costco', 'admin');
INSERT INTO shoppingStores (store_title, username) VALUES ('Costco', 'developer');
INSERT INTO shoppingStores (store_title, username) VALUES ('REI', 'admin');
INSERT INTO shoppingStores (store_title, username) VALUES ('Goodwill', 'admin');
INSERT INTO shoppingStores (store_title, username) VALUES ('Vons', 'admin');

INSERT INTO shoppingLists (store_id, username) VALUES (2, 'admin'); 
INSERT INTO shoppingLists (store_id, username) VALUES (2, 'admin'); 
INSERT INTO shoppingLists (store_id, username) VALUES (2, 'admin'); 
INSERT INTO shoppingLists (store_id, username) VALUES (3, 'admin'); 
INSERT INTO shoppingLists (store_id, username) VALUES  (4, 'admin');

INSERT INTO items (item_title, list_id, username) VALUES 
  ('apples', 1, 'admin'),
  ('bananas', 1, 'admin'),
  ('oranges', 1, 'admin'),
  ('kiwis', 2, 'admin'),
  ('toilet paper', 3, 'admin');