# Circuit DB
The DB that can store 1 TB in just 1 Byte.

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
cb -> c
ca -> c
bc -> c
aa -> a
Then, continue till last 2 itterations:
ac -> a
c -> c (Doesn't have a pair, so it stays the same)
Then:
ac -> a

#### All possible combinations for these 3 letters 'a b c':
aa ab ba bb ac bc ca cc cb 

#### So we need to map every 2 letters to a unique letter
#### Now this is the problem, because for so many combinations there are only 3 letters.
#### To achieve this we need to add one more flag to this mapping
#### But which flag to add? And how to use it at decoding?


