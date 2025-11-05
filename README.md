## Welcome to the Shopping List Tracker Application 

This project is an Express/Pug application that uses PostgreSQL for the RDBMS, JavaScript for the application's server-side logic, and the command line for running the application to enable individual users to create multiple shopping lists for multiple stores.

Please make sure you have installed and functional versions of the following prior to moving forward with steps 1-8 outlined below:
* Node (v18.15.0), 
* npm (v9.5.0),
* browser (Google Chrome, Version 127.0.6533.120),
* Express, 
* Pug, 
* PostgreSQL (v14.12 (Homebrew)), 
* node-postgres, 
* and any other npm modules (used for dependency management and listed in the package.json file)  


Please follow steps 1-8 outlined below to set up your database, import schema and seed data, install dependencies, log-in, and start using the application to create, read, edit, and/or delete lists and the data stored within those lists.

### How to install, configure, and run the application:
1. From the command line, create a PostgreSQL database called shoppingApp
* `createdb shoppingApp` 

2. Navigate to the project folder directory, `shoppingListApp`, and import `schema.sql` file into the `shoppingApp` database
* `psql -d shoppingApp < schema.sql` 

3. Import `seed-data.sql` file located in the `lib` folder into the `shoppingApp` database
* `psql -d shoppingApp < lib/seed-data.sql`

4. Import `users.sql` file located in the `lib` folder into the `shoppingApp` database
* `psql -d shoppingApp < lib/users.sql`

5. Run command `npm install` from the command line to install all project packages and dependencies. 

6. Run command `npm start` from the command line to start the application

7. Enter [http://localhost:3000/] in your browser's search bar where you will be directed to the application's sign-in page

8. Use either of the credentials below to signin:
* username: `admin` and password: `secret` 
* username: `developer` and password: `letmein`


### How to use the app: 

* Once successfully logged-in and redirected to the `/stores` starting page, you'll see a list of shopping stores which you can click on to view existing lists, add new lists, edit the store title, or delete the store and its associated lists.  

* Add a new store by clicking on the `Add Store` hyperlink. You'll be directed to the `addStore` page where you will be prompted to enter the title for your new store. If you try to add a store that already exists within your user profile, you will recieve an error message that the `The shopping store title must be unique.`. Try again and enter a unique store title then click the save button. 
  > If signed in as `admin`, you will see the results of implementing a process called pagination where the amount of output per page is limited to a maximum item count of 5. This process of limiting output is used for displaying the stores, the lists for a specific store, and the items for a specific list. If a URL is given with an invalid page number, an error message will be issued and the user will be directed to an existing page.

* Click on a specific store's hyperlink and you'll be directed to that store's list of shopping lists. From this point, you can choose to click the `Edit Store` hyperlink where you can rename the store or delete the store and its associated lists, click the `All Stores` hyperlink where you will be directed back to the starting page, `/stores`, or click the `New List` hyperlink creating a new list in the `shoppingLists` schema within the `shoppingApp` PostgreSQL database that will be reflected immediately in your application. The title of the new list has a default value equal to the timestamp of when it was created. 

* Click on a specific list's hyperlink and you'll see multiple hyperlinks that when clicked can either create a new list, direct you back to all of the stores, direct you back to the current store's shopping lists, direct you to a page to edit the list where you can delete the list and all associated items, enter a new title for the list, or cancel and be directed back to the list, and lastly, direct you to a page where you can add an item to the current list. If there aren't any items in the current list, there will be a prompt asking the user to add an item. If there are existing items in the list, you can click on a specific item's hyperlink to edit the item's title or delete the item. 

### How the app works 

* This application uses JavaScript for the application's server side logic. Within the main JS file, `shoppingListApp.js`, many Node.js modules are included using the built-in CommonJS module function, `require()`, and assigned to a variable. 

* A start script was added to the application's `package.json` file so that any user can start the application with the `npm start` command. The start script uses a Node program called `nodemon` to monitor any changes to the application's files and restart the program each time a file changes. 

* `Express` is a Node.js web application framework that provides features to manage data, implement logic, and create custom middleware and routes to handle incoming HTTP requests and errors. The `express` module is one of the modules required where the value returned by `require("express")` is a function. The function is invoked and assigned to an application object named `app`. Within `shoppingListApp.js`, there are many references to this `app` object where each call defines specific routes to handle requests for varying HTTP methods and path patterns.

* Express methods like `app.use` and `app.get` use callback functions called middleware functions that can access and manipulate the request and response objects per the application requirements. Middleware must either generate an HTTP response or tell Express to execute the `next()` middleware function. 

* `express-validator` is a Node.js module that lets the application sanitize and validate user inputs by using a validation chain. The chain is passed as an array argument and is processed when the `validationResult` function is invoked within the error-handling middleware.

* `express-session` is a Node.js module that provides support for persisting data over multiple request/response cycles by generating a unique session ID whenever a client browser makes an initial HTTP request to the application and then uses that ID to identify the client in future requests.  The app stores any data needed to persist under the session ID and sends the ID to the client in a cookie. The browser than sends the cookie back to the server as part of each subsequent request.

* `express-session` provides a default data store that does not persist data across restarts of the application or browser restarts. To persist data, the `connect-loki` module is used which lets `express-session` use a NoSQL database as the session data store.

* `express-flash` is a Node.js module that uses `express-session` to persist multiple messages over multiple request/response cycles to render flash messages once and then disappear the next time the browser makes a new request. 

* The `catchError` wrapper function is placed around all async middleware to catch asynchronous exceptions. The code for this function is saved in a module and required as part of `shoppingListApp.js`. This function takes a `handler` (an async middleware) as its argument and returns a new middleware. When the function is called, the returned middleware invokes the original hadler, creates a resolved Promise which has the value returned by the original handler function. If the handler raises an exception, an error will be returned.

* The `PgPersistance` module is required as part of `shoppingListApp.js` so that the application is able to use a database to store data. The `PgPersistance` module requires the Node.js `pg` module which lets the application interact with a PostgreSQL database. `Pg` ensures that PostgreSQL won't interpret characters that might cause problems as syntactic elements. Utilizing parameterized queries helps avoid SQL injection that may contain malicious content. The `db-Query` module is also required for the `PgPersistance` module in order to have a singular function for the application to perform most queries. This function creates a `Client` object, connects to the database, runs the query, closes the connection, returns the results, and raises an exception whan an error occurs. 

* Pug, a view templating engine, is used to define and generate dynamic HTML content for this application. In order to add support for Pug, Express was told to use the Pug view engine and where it should look for view templates required by the application. A helpful feature of templating engines is allowing the route callbacks to pass variables into the views where then the view engine can use those variables to render dynamic content. 

* `morgan` is a Node.js module that this Express application uses to log data in a reasonably compact format including the IP number of the client, the remote user name, if available, the date and time in UTC, the HTTP request method, the requested resource, the HTTP version of the request, the HTTP status code, and the length in bytes of the HTTP response body. This information can be useful for debugging purposes.  

* Static assets which are downloaded from the server by the browser are saved in a subdirectory of the `public` project folder called. The `express.static` method is called to create a middleware that is then passed to `app.use`. Express calls this function each time it receives an HTTP request. 

* To define the request body, Express is told to expect form data in URL-encoded format. This is done by calling `express.urlencoded` and adding the return value as a middleware that gets called during every request/response cycle. 

* The last middleware in the application is an error handler that accepts four arguments with the first argument being an `Error` object. If the application creates an error, then this middleware will use flash messaging to print the error message to the browser and redirect the user to the starting page, `/stores`. More extensive information about the error will be logged to the terminal. 

### Design choices and trade-offs: 
* No unique constraints on the Shopping List Title or Shopping Items Title within the `shoppingLists` and `items` schemas. I wanted the user to be able to add the same list title to different stores and the same items to multiple lists. The user provided data is validated to ensure only unique list titles and unique item titles are added to a singular store or list. This was done so that different stores can hold the same titled list as well as different users can have the same titled lists. 

* No unique constraint on the Shopping Store Title within the `shoppingStores` schema; however, the user-provided data for creating a new store is validated to ensure only unique store titles are added to a user's profile. 

### Additional details the grader may need to run the application:

* Project Requirement: If a user is not signed in and tries to access a URL that requires authentication, he or she will first be redirected to the application's sign-in page. Prior to being redirected, the URL which was entered with the initial HTTP request is assigned to the `params` property of the `req.session` object using `req.originalURL` property.

  > e.g. When a user who is not logged in requests the URL of [http://localhost:3000/stores/2/1/1/editItem], the app will first ask the user to login. Once the user logs in successfully as `admin`, the app will proceed directly to the original page requested. If the user logs in with the `developer` credentials, the app will be redirected to the start page, `/stores`. An error message will be issued explaining `'Invalid URL parameters.'` since that specific route exists for the `admin` profile and not the `developer` profile. 