# Circuit DB
The DB that can store 1 TB in just 3 Bytes.

Using a special algorithm called `Circuit` it compresses down any value to a single byte. It prioritizes space over anything else.

## Circuit Algorithm Whitepaper

#### Having this string 
abcbcabcaa

#### We need to compress that down to one letter for example:
a

#### To achieve this, the idea is to map 2 letters to 1 letter, for example:
ab -> a

#### And continue doing this until we have only one letter left, and loop again until we have only one letter left at the end of the string:
ab -> a
cb -> b
ca -> c
Then, continue till last itterations:
ab -> a
cb -> b
..etc
Then:
ac -> a

#### So we need to map every 2 letters to a unique letter.
    Now this is the problem, because for so many combinations there are only 3 letters.
    To achieve this we need to add one more flag to this mapping
    But which flag to add? And how to use it at decoding?

#### Ideas:

- Map so many times until the unique letters are over, in this case 3 sub iterations and then again

    First Iteration:
    (ab)(cb)(ca)bcaa
    Second Iteration:
    (ab)(cb)(ca)a
    Third Iteration:
    (ab)(ca)
    Fourth Iteration:
    ac

    Then if no matches were found for this last iteration, then keep adding another chunk to the end of the string and repeat the process.
    At the end we either remain with a single letter either with a set that do not have matches anymore.

    Pros: 
    - Easy to implement
    - Not much iterations, which means faster compression
    Cons:
    - Not efficient, can't compress down to 1 byte


#### DB files structure and db files format

##### Structure
This circuit folder will contain only dbs files, we will not store anywhere any other file, we'll not have even a config file, because everything will be passed as environment variables, to configure the DB, othervise it can take a --env-file as argument to read the environment variables from a file, if needed.

The default file should be named `default` and stored in some directory, for example `usr/opt/circuit/`
Then other files can be added there, for example `usr/opt/circuit/namespace1`, `usr/opt/circuit/namespace2`, etc. each representing a different db file.

Splitting dbs by namespace is convenient because we can have different dbs for different purposes, and we can easily switch between them. And also we can easily sort things and that may add up to the performance.

##### The DB files
The file body is required to contain the version of the DB file format, so that we can know how to read it.
e.g.:
```
v1.0.1
```

Then the file body should contain the data, in a key value format and divided special separator, for example `|`:
And the first line should contain version and then the key value pairs:
```
v1.0.1
SomeKey1=SomeValue1|SomeKey2=SomeValue2|SomeKey3=SomeValueWIth\|SpecialChar|SomeKey4=SomeValueWith\=SpecialChar|=SomeValue

```

The special chars = and | should be escaped with \ this way we can read the data correctly.
We chose these chars because are not this common in the data.
If the value doesn't have a key then the key should be empty, but anyway start with =, for example, here we store 3 pairs of data:
```
v1.0.1
=SomeValue1|=SomeValue2|=SomeValueWIth\=SpecialChar\|AnotherSpecialChar
```
