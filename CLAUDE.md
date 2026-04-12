This is for a project called unquery.  This will receive as input either a file or directory of files that may have javascript code utilizing jQuery and it will compile this back to vanilla javascript code. This should be callable as a cli.  Ideally this will be included as a build step.

## Code Style
Prefer shorter functions that have great documentation.
Ensure that the cyclomatic complexity on any one function is no more than 15.
Keep code that fetches data separate from code that does operations on data.

## Requirements
Ensure that all third party libraries are currently being developed and as an additional metric you can use number of stars.
Ensure that which jQuery apis that we are compiling can be specified by the command line.
Ensure that adding jQuery apis is modular so that we can add more later.
Start with the following jQuery apis: attr, append, and before.
Avoid compiling to calls to the javascript property innerHTML.  Instead use the browser api of createElement and set any attributes this way to ensure that we are not introducing security vulnerabilities into our code. 

## Testing
Ensure that all functions have solid unit test cases.
Ensure that an integration test case is handled by ensuring that dom changes in the jQuery files complete an equivalent change to the vanilla js files.
