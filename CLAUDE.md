This is for a project called unquery.  This will receive as input either a file or directory of files that may have javascript code utilizing jQuery and it will compile this back to vanilla javascript code. This should be callable as a cli.  Ideally this will be included as a build step.

## Code Style
Prefer shorter functions that have great documentation.
Ensure that the cyclomatic complexity on any one function is no more than 15.
Keep code that fetches data separate from code that does operations on data.

## Requirements
Ensure that all third party libraries are 


## Testing
Ensure that all functions have solid unit test cases.
Ensure that an entire end to end test case is handled by ensuring that dom changes in the jQuery files complete an 
