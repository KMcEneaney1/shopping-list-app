const express = require("express");
const app = express();
const morgan = require("morgan");
const { body, validationResult } = require("express-validator");
const session = require("express-session"); 
const store = require("connect-loki"); 
const LokiStore = store(session);
const flash = require("express-flash");
const catchError = require("./lib/catch-error");
const PgPersistence = require("./lib/pg-persistence");
const host = "localhost"; 
const port = 3000;
const PAGINATION_LIMIT = 5;

// Detect unauthorized access to routes.
const requiresAuthentication = (req, res, next) => {
  if (!res.locals.signedIn) {
    req.session.params = req.originalUrl;
    res.redirect("/users/signin");
  } else {
    delete req.session.params;
    next();
  }
};

app.set("views", "./views");
app.set("view engine", "pug");

app.use(morgan("common"));
app.use(express.static("public"));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  cookie: {
    httpOnly: true,
    maxAge: 31 * 24 * 60 * 60 * 1000, // 31 days in millseconds
    path: "/",
    secure: false,
  },
  name: "shopping-app-session-id",
  resave: false,
  saveUninitialized: true,
  secret: "this is a secret value",
  store: new LokiStore({}),
}));

app.use(flash());

//Create a new datastore
app.use((req, res, next) => {
  res.locals.store = new PgPersistence(req.session);
  next();
});

// Extract session info
app.use((req, res, next) => {  
  res.locals.username = req.session.username;
  res.locals.signedIn = req.session.signedIn;
  res.locals.flash = req.session.flash;
  delete req.session.flash;
  next();
});

//Handles GET requests to the / path and redirects to start page 
app.get("/", (req, res) => {
  res.redirect("/stores");
})

//Retrieves stores for loggedin user 
app.get("/stores", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let store = res.locals.store;
    let shoppingStores = await store.sortedStores();
    let page;

    //Calculate total number of pages
    const totalPages = Math.ceil(shoppingStores.length / PAGINATION_LIMIT);
      
    if (!req.query.page) {
      page = 1;
    } else {
      page = parseInt(req.query.page);

      //Validate page number and issue error message if URL is given with invalid page number
      if (Number.isNaN(page) || page > totalPages || page <= 0) {
        req.flash("error", "Invalid page number provided.");
        res.redirect(`/stores`);
        return;
      }
    }

    //Calculates start and end indexes for the requested page
    const startIndex = (page - 1) * PAGINATION_LIMIT;
    const endIndex = page * PAGINATION_LIMIT;

    //Slice the stores array based on the indexes
    const paginatedStores = shoppingStores.slice(startIndex, endIndex);

    res.render("stores", { shoppingStores: paginatedStores, totalPages, current: page});
  })
);

//Reneders page for adding a new store 
app.get("/stores/addStore", 
  requiresAuthentication,
  (req, res) => {
    res.render("add-store");
}); 

//Reneders page for editing a  store 
app.get("/stores/:storeId/editStore", 
  requiresAuthentication,
  catchError(async(req, res) => {
    let storeId = req.params.storeId;
    let storeInfo = await res.locals.store.loadStore(storeId);

    res.render("edit-store", { storeInfo });
  })
); 


//Create a new store and add to database table 
app.post("/stores", 
  requiresAuthentication,
  [
    body("shoppingStoreTitle")
      .trim()
      .isLength({ min: 1 })
      .withMessage("The shopping store title is required.")
      .isLength({ max: 100 })
      .withMessage("Shopping store title must be between 1 and 100 characters."),
  ],
  catchError(async (req, res) => {
    let errors = validationResult(req);
    let shoppingStoreTitle = req.body.shoppingStoreTitle;

    //rerender the page to handle validation errors
    const rerenderNewList = () => {
      res.render("add-store", {
        shoppingStoreTitle,
        flash: req.flash(),
      });
    };

    if (!errors.isEmpty()) {
      errors.array().forEach(message => req.flash("error", message.msg));
      rerenderNewList();
    } else if (await res.locals.store.existsStoreTitle(shoppingStoreTitle)) {
      req.flash("error", "The shopping store title must be unique.");
      rerenderNewList();
    } else {
      let created = await res.locals.store.createStore(shoppingStoreTitle);
      if (!created) {
        req.flash("error", "The shopping store title must be unique.");
        rerenderNewList();
      } else {
        req.flash("success", "The shopping store has been created.");
        res.redirect("/stores");
      }
    } 
  })
);

//Retrieves lists for specified store ID
app.get("/stores/:storeId", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let store = res.locals.store;
    let storeInfo = await store.loadStore(storeId);
    
   
    //handles invalid URL input
    if (!storeInfo) {
      req.flash("error", "Invalid URL parameters.")
      res.redirect("/stores");     
    } else {
      let shoppingLists = await store.sortedLists(storeId);

      //Pagination
      let page;
      const totalPages = Math.ceil(shoppingLists.length / PAGINATION_LIMIT);
        
      if (!req.query.page) {
        page = 1;
      } else {
        page = parseInt(req.query.page);
  
        //Validate page number and issue error message if URL is given with invalid page number
        if (Number.isNaN(page) || page > totalPages || page <= 0) {
          req.flash("error", "Invalid page number provided.");
          res.redirect(`/stores/${storeId}`);
          return;
        }
      }
  
      //Calculates start and end indexes for the requested page
      const startIndex = (page - 1) * PAGINATION_LIMIT;
      const endIndex = page * PAGINATION_LIMIT;
  
      //Slice the stores array based on the indexes
      const paginatedLists = shoppingLists.slice(startIndex, endIndex);

      res.render("lists", { shoppingLists: paginatedLists, storeInfo, current: page, totalPages});
    } 
  })
);

//Deletes selected store
app.post("/stores/:storeId/destroy", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;

    let deleted = await res.locals.store.deleteStore(storeId);
    if (!deleted) throw new Error();

    req.flash("success", "Store was deleted");
    res.redirect(`/stores`);
  })
);

//Editing Shopping Store title
app.post("/stores/:storeId",  
  requiresAuthentication,
  [
  body("shoppingStoreTitle")
  .trim()
  .isLength({ min: 1 })
  .withMessage("The shopping store title is required.")
  .isLength({ max: 100 })
  .withMessage("Shopping store title must be between 1 and 100 characters."),
],
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let errors = validationResult(req);
    let shoppingStoreTitle = String(req.body.shoppingStoreTitle);
    let storeInfo = await res.locals.store.loadStore(storeId);

    const rerenderNewList = () => {
      res.render("edit-store", {
        storeInfo,
        shoppingStoreTitle,
        flash: req.flash(),
      });
    };

    if (!errors.isEmpty()) {
      errors.array().forEach(message => req.flash("error", message.msg));
      rerenderNewList();
    } else if (await res.locals.store.existsStoreTitle(shoppingStoreTitle)) {
      req.flash("error", "The shopping store title must be unique.");
      rerenderNewList();
    } else {
      let revised = await res.locals.store.editStoreTitle(shoppingStoreTitle, storeId);
      if (!revised) {
        req.flash("error", "The shopping store title must be unique.");
        rerenderNewList();
      } else {
        req.flash("success", "The shopping store title has been changed.");
        res.redirect(`/stores/${storeId}`);
      }
    } 
  })
);

//Retrieves page for adding a new list
app.get("/stores/:storeId/newList", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let created = await res.locals.store.createList(storeId);
    if (!created) {
      res.redirect(`/stores/${storeId}`);
    };

    req.flash("success", "New list was created.");
    res.redirect(`/stores/${storeId}`);
  }) 
); 

//Retrieves items for specified list
app.get("/stores/:storeId/:listId", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let listId = req.params.listId;

    if (!parseInt(listId)) {
      req.flash("error", "Invalid URL parameters.")
      res.redirect(`/stores/${storeId}`);     
      return;
    }

    let store = res.locals.store;
    let listInfo = await store.loadList(listId, storeId); 

    //handles invalid URL input
    if (!listInfo) {
      req.flash("error", "Invalid URL parameters.")
      res.redirect(`/stores/${storeId}`);     
    } else {
      let shoppingItems = await store.sortedItems(listId); 

      //Pagination
      let page;
      const totalPages = Math.ceil(shoppingItems.length / PAGINATION_LIMIT);
        
      if (!req.query.page) {
        page = 1;
      } else {
        page = parseInt(req.query.page);
  
        //Validate page number and issue error message if URL is given with invalid page number
        if (Number.isNaN(page) || page > totalPages || page <= 0) {
          req.flash("error", "Invalid page number provided.");
          res.redirect(`/stores/${storeId}/${listId}`);
          return;
        }
      }
  
      //Calculates start and end indexes for the requested page
      const startIndex = (page - 1) * PAGINATION_LIMIT;
      const endIndex = page * PAGINATION_LIMIT;
  
      //Slice the stores array based on the indexes
      const paginatedLists = shoppingItems.slice(startIndex, endIndex);

      res.render("items", { shoppingItems: paginatedLists, listInfo, totalPages, current: page }); 
    }   
  })
);

//Retrieves view for editing list 
app.get("/stores/:storeId/:listId/edit", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let listId = req.params.listId;

    let store = res.locals.store;
    let listInfo = await store.loadList(listId, storeId);

    //handles invalid URL input
    if (!listInfo) {
      req.flash("error", "Invalid URL parameters.")
      res.redirect(`/stores/${storeId}`);     
    } else {
      res.render("edit-list", { listInfo });
    }
  })
);

//Editing Shopping List title
app.post("/stores/:storeId/:listId",  
  requiresAuthentication,
  [
  body("shoppingListTitle")
  .trim()
  .isLength({ min: 1 })
  .withMessage("The shopping store title is required.")
  .isLength({ max: 100 })
  .withMessage("Shopping store title must be between 1 and 100 characters."),
],
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let listId = req.params.listId;
    let errors = validationResult(req);
    let shoppingListTitle = String(req.body.shoppingListTitle);
    let listInfo = await res.locals.store.loadList(listId, storeId);

    const rerenderNewList = () => {
      res.render("edit-List", {
        listInfo,
        shoppingListTitle,
        flash: req.flash(),
      });
    };

    if (!errors.isEmpty()) {
      errors.array().forEach(message => req.flash("error", message.msg));
      rerenderNewList();
    } else if (await res.locals.store.existsListTitle(shoppingListTitle, storeId)) {
      req.flash("error", "The shopping list title must be unique.");
      rerenderNewList();
    } else {
      let revised = await res.locals.store.editListTitle(shoppingListTitle, listId);
      if (!revised) {
        req.flash("error", "The shopping list title must be unique.");
        rerenderNewList();
      } else {
        req.flash("success", "The shopping list title has been changed.");
        res.redirect(`/stores/${storeId}/${listId}`);
      }
    } 
  })
);

//Deletes selected list
app.post("/stores/:storeId/:listId/destroy", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let listId = req.params.listId;

    let deleted = await res.locals.store.deleteList(listId);
    if (!deleted) throw new Error();

    req.flash("success", "List was deleted");
    res.redirect(`/stores/${storeId}`);
  })
);

//Retrieves page to create new item to add to list
app.get("/stores/:storeId/:listId/addItem", 
  requiresAuthentication,
  (req, res) => {
  let storeId = req.params.storeId;
  let listId = req.params.listId;
  res.render("new-item", { storeId, listId });
});


//Creates new item and adds to existing list
app.post("/stores/:storeId/:listId/addItem", 
  requiresAuthentication,
  [
    body("shoppingListItem")
    .trim()
    .isLength({ min: 1 })
    .withMessage("The shopping item title is required.")
    .isLength({ max: 100 })
    .withMessage("Shopping item title must be between 1 and 100 characters."),
],
  catchError(async (req, res) => {
    let errors = validationResult(req);
    let shoppingListItem = req.body.shoppingListItem;
    let listId = req.params.listId;
    let storeId = req.params.storeId;

    const rerenderNewList = () => {
      res.render("new-item", {
        shoppingListItem,
        listId,
        storeId,
        flash: req.flash(),
      });
    };

    if (!errors.isEmpty()) {
      errors.array().forEach(message => req.flash("error", message.msg));
      rerenderNewList();
    } else if (await res.locals.store.existsItemTitle(shoppingListItem, listId)) {
      req.flash("error", "The item's title must be unique.");
      rerenderNewList();
    } else {
      let created = await res.locals.store.createItem(shoppingListItem, listId);
      if (!created) {
        req.flash("error", "The item title must be unique.");
        rerenderNewList();
      } else {
        req.flash("success", "The item has been created.");
        res.redirect(`/stores/${storeId}/${listId}`);
      }
    } 
})
);

//Retrieves page for editing item
app.get("/stores/:storeId/:listId/:itemId/editItem", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let listId = req.params.listId;
    let itemId = req.params.itemId;
    let store = res.locals.store;

    let itemInfo = await store.loadItem(itemId, listId);

    //Handles invalid URL input
    if (!itemInfo) {
      req.flash("error", "Invalid URL parameters.")
      res.redirect(`/stores/${storeId}/${listId}`);
    } else {
      res.render("edit-item", { itemInfo, storeId: storeId });
    }  
  })
);

//Deletes selected item
app.post("/stores/:storeId/:listId/:itemId/destroy", 
  requiresAuthentication,
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let listId = req.params.listId;
    let itemId = req.params.itemId;

    let deleted = await res.locals.store.deleteItem(itemId);
    if (!deleted) throw new Error();

    req.flash("success", "Item was deleted");
    res.redirect(`/stores/${storeId}/${listId}`);
  })
);


//Editing Item title
app.post("/stores/:storeId/:listId/:itemId/editItem", 
  requiresAuthentication,
  [
  body("shoppingListItem")
  .trim()
  .isLength({ min: 1 })
  .withMessage("The shopping store title is required.")
  .isLength({ max: 100 })
  .withMessage("Shopping store title must be between 1 and 100 characters."),
  ],
  catchError(async (req, res) => {
    let storeId = req.params.storeId;
    let listId = req.params.listId;
    let itemId = req.params.itemId;
    let errors = validationResult(req);
    let itemTitle = req.body.shoppingListItem;
    let itemInfo = await res.locals.store.loadItem(itemId, listId);

    if (!itemInfo) {
      req.flash("error", "Invalid URL parameters.")
      res.redirect(`/stores/${storeId}/${listId}`);
      return;
    }

    const rerenderNewList = () => {
      res.render("edit-item", {
        itemInfo,
        itemTitle,
        storeId,
        flash: req.flash(),
      });
    };

    if (!errors.isEmpty()) {
      errors.array().forEach(message => req.flash("error", message.msg));
      rerenderNewList();
    } else if (await res.locals.store.existsItemTitle(itemTitle, listId)) {
      req.flash("error", "The item title must be unique.");
      rerenderNewList();
    } else {
      let revised = await res.locals.store.editItemTitle(itemTitle, itemId);
      if (!revised) {
        req.flash("error", "The item title must be unique.");
        rerenderNewList();
      } else {
        req.flash("success", "The item's title has been changed.");
        res.redirect(`/stores/${storeId}/${listId}`);
      }
    } 
  })
);

//Render the signin page
app.get("/users/signin", (req, res) => {
  req.flash("info", "Please sign in.");
  res.render("sign-in", {
    flash: req.flash(),
  });
});

//Handles Sign In form submission
app.post("/users/signin", 
  catchError(async (req, res) => {
    let username = req.body.username.trim();
    let password = req.body.password;

    let authenticated = await res.locals.store.authenticate(username, password);

    if (!authenticated) {
      req.flash("error", "Invalid Credentials.")
      res.render("sign-in", {
        flash: req.flash(),
        username: req.body.username,
      });
    } else {
      req.session.username = username;
      req.session.signedIn = true;
      req.flash("info", "Welcome!");

      if (req.session.params) {
        res.redirect(`${req.session.params}`)
      } else {
        res.redirect("/stores");
      }
    }
  })
);

//Handles sign out
app.post("/users/signOut", (req, res) => {
  delete req.session.username;
  delete req.session.signedIn;
  delete req.session.params;
  res.redirect("/users/signIn");
})

// Error handler
app.use((err, req, res, _next) => {
  req.flash("error", "Error: " + err.message)
  console.log(err); // Writes more extensive information to the console log
  res.redirect('/stores');
});

// Tells express to listen for HTTP requests on the specified host and port 
app.listen(port, host, () => {
  console.log(`Todos is listening on port ${port} of ${host}!`);
});