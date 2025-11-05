const { Client } = require("pg");
const { dbQuery } = require("./db-query");
const bcrypt = require("bcrypt");

module.exports = class PgPersistence {

  constructor(session) {
    this.username = session.username;
  }
 
  // Returns a Promise that resolves to `true` if `username` and `password`
  // combine to identify a legitimate application user, `false` if either sthe
  // `username` or `password` is invalid.
  async authenticate(username, password) {
    const FIND_HASHED_PASSWORD = "SELECT password FROM users" +
                         "  WHERE username = $1";

    let result = await dbQuery(FIND_HASHED_PASSWORD, username);
    if (result.rowCount === 0) return false;

    return bcrypt.compare(password, result.rows[0].password);
  }

  // Returns a promise that resolves to the store with the specified store ID. 
  // The Promise resolves to `undefined` if the store is not found.
  async loadStore(storeId) {
    const FIND_STORE = "SELECT * FROM shoppingStores WHERE username = $2 AND id = $1";

    let result = await dbQuery(FIND_STORE, storeId, this.username);
    return result.rows[0];
  }

  // Returns a promise that resolves to the list with the specified list ID and store ID. 
  // The Promise resolves to `undefined` if the list is not found.
  async loadList(listId, storeId) {
    const FIND_LIST = "SELECT shoppingLists.id, shoppingLists.store_id, shoppingLists.list_title, shoppingStores.store_title, shoppingLists.username FROM shoppingLists LEFT OUTER JOIN shoppingStores ON shoppingStores.id = shoppingLists.store_id WHERE shoppingLists.username = $1 AND shoppingLists.id = $2 AND shoppingLists.store_id = $3";

    let result = await dbQuery(FIND_LIST, this.username, listId, storeId);
    return result.rows[0];
  }
  
  // Returns a promise that resolves to the item with the specified list ID. 
  // The Promise resolves to `undefined` if the item is not found.
  async loadItem(itemId, listId) {
    const FIND_ITEM = "SELECT items.id, items.list_id, items.item_title FROM items WHERE items.username = $2 AND items.id = $1 AND items.list_id = $3";

    let result = await dbQuery(FIND_ITEM, itemId, this.username, listId);
    return result.rows[0];
  }

  // Returns a promise that resolves to a sorted list of all the stores
  // for the current user. The list is sorted by title (case-insensitive). 
  async sortedStores() {
    const FIND_STORES = "SELECT * FROM shoppingStores WHERE username = $1 ORDER BY LOWER(store_title) ASC";

    let result = await dbQuery(FIND_STORES, this.username);
    return result.rows;
  }

  // Returns a promise that resolves to a sorted list of all the lists
  // for the current store and user. The list is sorted by title (case-insensitive).   
  async sortedLists(storeId) {
    const FIND_LISTS = "SELECT * FROM shoppingLists WHERE store_id = $1 AND username = $2 ORDER BY LOWER(list_title) ASC";

    let result = await dbQuery(FIND_LISTS, storeId, this.username);
    return result.rows;
  }

  // Returns a promise that resolves to a sorted list of all the items
  // for the current store, list, and user. The list is sorted by title (case-insensitive).     
  async sortedItems(listId) {
    const FIND_ITEMS = "SELECT * FROM items WHERE list_id = $1 AND username = $2 ORDER BY LOWER(item_title) ASC";

    let result = await dbQuery(FIND_ITEMS, listId, this.username);
    return result.rows;
  }

  // Delete a store and all of its lists and items (handled by cascade). Returns a
  // Promise that resolves to `true` on success, false if the store doesn't exist.
  async deleteStore(storeId) {
    const DELETE_STORE = "DELETE FROM shoppingStores WHERE id = $1 AND username = $2";
    
    let result = await dbQuery(DELETE_STORE, storeId, this.username);
    return result.rowCount > 0;
  }

  // Delete a list and all of its items (handled by cascade). Returns a
  // Promise that resolves to `true` on success, false if the list doesn't exist.
  async deleteList(listId) {
    const DELETE_LIST = "DELETE FROM shoppingLists WHERE id = $1 AND username = $2";
    
    let result = await dbQuery(DELETE_LIST, listId, this.username);
    return result.rowCount > 0;
  }

  // Delete an item. Returns a Promise that resolves to `true` on success, false if the list doesn't exist.
  async deleteItem(itemId) {
    const DELETE_ITEM = "DELETE FROM items WHERE id = $1 AND username = $2";
    
    let result = await dbQuery(DELETE_ITEM, itemId, this.username);
    return result.rowCount > 0;
  }

  // Returns a Promise that resolves to `true` if a shopping store with the specified
  // title exists in the list of shopping stores, `false` otherwise.
  async existsStoreTitle(title) {
    const FIND_STORE = "SELECT null FROM shoppingStores WHERE LOWER(store_title) LIKE LOWER($1) AND username = $2";

    let result = await dbQuery(FIND_STORE, title, this.username);
    return result.rowCount > 0;
  }

  // Returns a Promise that resolves to `true` if a shopping lits title with the specified
  // title exists in the specified list, `false` otherwise.
  async existsListTitle(title, storeId) {
    const FIND_LIST = "SELECT null FROM shoppingLists WHERE LOWER(list_title) LIKE LOWER($1) AND store_id = $2 AND username = $3";

    let result = await dbQuery(FIND_LIST, title, storeId, this.username);
    return result.rowCount > 0;
  }

  // Returns a Promise that resolves to `true` if a shopping item with the specified
  // title exists in the specified list, `false` otherwise.
  async existsItemTitle(itemTitle, listId) {
    const FIND_ITEM = "SELECT null FROM items WHERE LOWER(item_title) LIKE LOWER($1) AND list_id = $2 AND username = $3";

    let result = await dbQuery(FIND_ITEM, itemTitle, listId, this.username);
    return result.rowCount > 0;
  }


  // Creates a new store with the specified title and adds it to the list of stores. 
  // Returns a Promise that resolves to `true` on success, `false` if the store title already exists.
  async createStore(title) {
    const CREATE_STORE = "INSERT INTO shoppingStores (store_title, username) VALUES ($1, $2)";

    let result = await dbQuery(CREATE_STORE, title, this.username);
    return result.rowCount > 0;
  }

  // Creates a new list with the specified title and adds it to the list of shopping lists. 
  // Returns a Promise that resolves to `true` on success, `false` if the list title already exists for a specific store.
  async createList(storeId) {
    const STORE_EXISTS = "SELECT * FROM shoppingStores WHERE id = $1";
    let exists = await dbQuery(STORE_EXISTS, storeId);

    //handles invalid URL parameter
    if (exists.rowCount === 0) return false;

    const CREATE_LIST = "INSERT INTO shoppingLists (store_id, username) VALUES ($1, $2)";

    let result = await dbQuery(CREATE_LIST, storeId, this.username);
    return result.rowCount > 0;
  }

  // Create a new item with the specified title and add it to the indicated shopping list
  // Returns a promise that resolves to `true` on success, `false` on failure.
  async createItem(itemTitle, listId) {
    const CREATE_ITEM = "INSERT INTO items (item_title, list_id, username) VALUES ($1, $2, $3)";

    let result = await dbQuery(CREATE_ITEM, itemTitle, listId, this.username);
    return result.rowCount > 0;
  }

  // Set a new title for the specified store ID. Returns a promise that
  // resolves to `true` on success, `false` if the store wasn't found.
  async editStoreTitle(title, storeId) {
    const EDIT_TITLE = "UPDATE shoppingStores SET store_title = $1 WHERE username = $2 AND id = $3";

    let result = await dbQuery(EDIT_TITLE, title, this.username, storeId);
    return result.rowCount > 0;
  }

  // Set a new title for the specified list ID. Returns a promise that
  // resolves to `true` on success, `false` if the store wasn't found.
  async editListTitle(title, listId) {
    const EDIT_TITLE = "UPDATE shoppingLists SET list_title = $1 WHERE username = $3 AND id = $2";

    let result = await dbQuery(EDIT_TITLE, title, listId, this.username);
    return result.rowCount > 0;
  }

  // Set a new title for the specified item ID. Returns a promise that
  // resolves to `true` on success, `false` if the store wasn't found.
  async editItemTitle(title, itemId) {
    const EDIT_TITLE = "UPDATE items SET item_title = $1 WHERE username = $3 AND id = $2";

    let result = await dbQuery(EDIT_TITLE, title, itemId, this.username);
    return result.rowCount > 0;
  }
}