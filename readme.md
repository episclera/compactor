# Circuit
**The algorithm and tool that can compress anything to a few symbols**

`Circuit` is a algorithm and tool that prioritizes space over anything else. It can compress any value even a 100 Terabytes file to a few symbols and it's lossless.

## Circuit Algorithm Whitepaper

The name Circuit was chose based on the main idea behind this algorithm which is not
to just compress things but also allow to stop/resume the compression process at any time, and be able to decode only a part of the compressed value.

The algorithm is based on a predefined DEX that maps long values to short values. The DEX is a simple key-value store that has the predefined values for the algorithm. Then the algorithm uses the DEX to encode and decode the values.
It does multiple iterations to compress the value down to a few symbols.

The DEX is composed of 2 modules named `Original-to-Token` and `MultipleTokens-to-Token`, in one we have the mapping from original values to a representation (Token) value. And the second is the mapping from `{MULTIPLE}` Tokens to `{SINGLE}` Token. The word multiple/single are wrapped in `{}` because these are configurable values and can change depending on how many original values we have in the first part of the DEX. 
It is worth to notice that every implementation of the algorithm can have a different DEX, one may have more original values and another may have less.

### But a few thing are in common for all implementations and only by implementing these rules the algorithm will work correctly:

- A correct implementation and it's DEX will always have the `Original-to-Token` and `MultipleTokens-to-Token` modules and all `{Single}` Tokens always will have same length and all `{Multiple}` Tokens will have the same length as
the `{Single}.length * 2` minimum. Why `* 2` minimum, because otherwise it will not compress the value but expand it and the algorithm will not be useful.
Some implementations may use more than `* 2` but it depends on the use case and the DEX.
- The tokens always will have minimum length of 2, because otherwise it will not compress the value but keep the end result at same length as the original value.
- The tokens always will be composed of minimum 2 symbols, in the original implementation it is `0 and 1` but it can be any others, it is up to the implementer to choose which symbols to use, the original implementation uses `0 and 1` because it is easier to understand and to implement.
- The less the length of the token the less the DEX will be and less original values  will be able to be compressed. In the case of using a 2 symbol token, the valid values will be `00, 01, 10, 11` and that means that only 4 values can be compressed down to 2 symbols. But if we use a 3 symbols token, the valid values will be `000, 001, 010, 011, 100, 101, 110, 111` and that means that 8 values can be compressed to 3 symbols. The more the length of the token or the more `Different` symbols used in tokens the more values can be compressed.
But again it depends on the use case and the DEX, but these statements should be
valid for any implementation of this algorithm.
- Based on last statements we understand that to increase the limit of potential original values that can be compressed can be achieved through 2 ways, we either increase the length of the token or we increase the number of `Different` symbols in the token, both of these actions has same result and outcome and both of these actions
will produce a second module of the DEX of same length, so is up to the implementer to choose which one to use.
- Each end result of the algorithm will have the format `{iterations count} {compressed value}` where the value will be compressed down to a few symbols and it doesn't matter how long the original value was. 
- The end compressed value will represent a token or multiple tokens, what that means basically is that the algorithm and the tool should allow to compress the value and stop to a specific iteration if needed and in case when there is no a iteration to `stop-at` provided then that means that the tool should continue to compress
till it reaches the smallest possible value, and the smallest possible value
length will always be equal to the length of a single token (no more or less).
- The iterations count always will be minimum 1, and will represent how many iterations was used to get to this end result. The iterations count is important because it will allow to decode only a part of the compressed value and to stop/resume the compression process at any point. Using this count we then can decode back
using same DEX and the same iterations count to get the original value back.
- The tool should use the visual representation below and work in a similar way to be able to compress and decompress the values correctly.

**DEX Example:**
```
Original-to-Token:
A -> 00
B -> 01
C -> 10
D -> 11
...etc

MultipleTokens-to-Token:
0001 -> 00    
1011 -> 01
1100 -> 10
1111 -> 11
...etc
```

**Encoding Process Representation:**
```
A -> 00  
          -> 00
B -> 01
                  -> 00     { iterations: 3 }
C -> 10
          -> 01
D -> 11
```

**Decoding Process Representation:**
```
               00  -> A
       00  ->       
               01  -> B
00 ->                        { iterations: 3 }
               10  -> C
       01  ->    
               11  -> D
```

**Now at the top we have all the requirements and rules that any implementation of this algorithm should follow, but below we listed some more points which are (Optional) fur a implementation of this algo but are recommended to fully leverage the power of this algorithm:**
- A tool that implements this algo should be `Version Agnostic` which means
any value compressed with any `OLDER` version of the same tool should be able to be decompressed with any `NEWER` version of the same tool. This is important because it will allow to upgrade the DEX without losing the ability to decompress the older values. And that can be achieved simple by just saving somewhere the version of the tool mapped to which DEX was used in that version.
Now since the end result/decoded value doesn't have any information about the version it may seem hard to understand which version was used to compress the value, but in fact this is not hard and is super simple.
If you read the requirements in the previous step you know that there is only 2 ways
to increase the limit of potential original values that can be compressed, and that is by increasing the length of the token or by increasing the number of `Different` symbols in the token. So if we have a value that was compressed with a 2 symbols token then this is our first version of the tool, if the length is 3 then this is our second version of the tool and so on. So by just looking at the length of the token we can understand which version of the tool was used to compress the value same
logic can be applied to the number of `Different` symbols we can understand which version of the tool was used to compress the value.
To make this process easier and not just map a Version of the tool to a DEX, we can
save this mapping somewhere in a file in a Smart way, in a commit-like way, for example:
```
[
    { version: 1, path: ./DEX1, token_length: 2, symbols: [0,1] }.
    { version: 2, path: ./DEX2, token_length: 3, symbols: [0,1,2] },
    { version: 3, path: ./DEX3, token_length: 4, symbols: [0,1] },
]
```
So now by just iterating over this array and fact checking the length of the token and
the symbols we can understand which version of the tool was used to compress the value, this way the end result doesn't need to have any information about the version of the tool used to compress the value.
- Another rule of thumb is that the tool implementing this should use streams or a technology similar to streams that allows to compress and decompress the values on the fly, and that consumes only partially the value and not the whole value at once. This is important because it will allow to compress and decompress values of any size and not just small values that can fit in memory. This is important because the main idea behind this algorithm is to be able to compress any value even a 100 Terabytes file to a few symbols. The algorithm allows to stop/resume the compression process at any time and streams is a perfect fit for this use case. Also by using streams the migration from a version to another version of the tool will be easier because the tool will be able to decompress the values on the fly and give partial results as soon as possible.
- By using streams or a similar technology the data can be transferred in batches to a
destination which means we can get results as soon as possible and control how much to consume and how much to produce this also protect such tools from OutOfMemory errors and allows to compress and decompress values of any size and may help to implement rate limiters if is a commercial tool or run analysis on the data while is being compressed or decompressed etc. etc.
- The algorithm is Programming Language Agnostic, but it is better to chose languages
that can run things in parallel or spawn multiple processes or run in threads the compression/decompression, this is important for speed, since the algorithm rely
on multiple iterations and even if these are super fast iterations and do not require much logic to be run it is still better to run them in parallel to get the results faster, now this will depend on the tool and the implementation some may run multiple iterations in same process some may run one iteration in one process and so on, but the main idea is that the tool should be able to do that or have a configuration to do that so that the end user can chose how to run the iterations and be able to get the best results in terms of speed, definitely the tool should come with a good default configuration that will work for most of the use cases.
- The algorithm is `Lossless` and it will stay like that, the tool implementing this should not have any option to compress the value in a lossy way, this is important because the main idea behind this algorithm is to be able to compress any value even a 100 Terabytes file to a few symbols and be able to get the original value back, so the tool should not have any option to compress the value in a lossy way, this is important because the end user should be able to trust the tool and the algorithm.
- The tool should have the possibility to either accept a string as input or a file or a stream as input, and the same for output, it should either produce a string or write it to a file or write to a writable stream, depending on user needs, this way the tool can be used in multiple ways and can be integrated in multiple systems.
- If the output is a file then there is no necessity to give it any extension or something like that the tool should be extension agnostic as long as the file content
follows the format `{iterations count} {compressed value}` the tool should be able to decompress it back correctly.
- The tool should have a configuration to either overwrite the output file content or
append the new compressed value to the file content or stream content. If append was chosen then the end result should be appended to the file content in a new line. This way when reading the file line by line the tool should understand that it refers in each line to an new compressed value, a new line is basically a divider between compressed values.
This way multiple processes can write/append to the same file.
- A nice to have feature would be to be able to connect to multiple machines
and distribute the work between them, for example some machines may iterate from iteration 1 to 10 and some machines may iterate from iteration 11 to 20 and so on, and the final machine may do only the final iteration and store the final file. This way the work can be distributed and the end result can be achieved faster, this is a nice to have feature and is not mandatory but is recommended for commercial tools or tools that need to compress/decompress a lot of data. By implementing this mechanism
the machines can be used also for data transportation while also using their CPU to compress/decompress the data, this way the data can be transferred faster and the end result can be achieved faster since the load was distributed between multiple machines, also by having such a mechanism the data can be gathered from multiple sources and compressed in one place for storage.
- A use case for the previous point may be storing Billions of Logs in just a few symbols, these may be old logs for some archive that do not need anymore to be accessed but may be needed in future for historical reasons, so by connecting
multiple machines together all these can send for example all logs from a day to a machine that will compress them and store them in a file, and then the next day the same process can be repeated and so on, this way the logs can be stored in a few symbols and can be decompressed at any time in future if needed, while consuming less space significantly it can be reduced like 10000 times or more, and the logs can be stored for a long time without worrying about the space. A single machine or disk can store data from entire Data-Centers just imagine the power of this algorithm and the tool that implements it.
- The tool may implement a custom format of the end result, while preserving the original format parts, a custom format may be `{iterations count} {compressed value} {metadata}` where the metadata are custom fields and can be used to store additional information about the compressed value, or make the querying of needed value much easier. This actually opens a lot of possibilities and can be used in multiple use cases, for example the compressed value may even be stored in a database in a separate column as string and the iterations count as well may be stored there then additional columns may be used to store the date and metadata, this way we can query for the needed data using the metadata columns and then decompressing the value for display or analysis. It can reduce the sizes of databases by Thousands of times, while preserving the data.

