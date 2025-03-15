# Circuit
**The algorithm and tool that can compress anything to a few symbols**

`Circuit` is a algorithm and tool that prioritizes space over anything else. It can compress any value even a 100 Terabytes file to a few symbols and it's lossless.

## Circuit Algorithm Whitepaper

The algorithm is super simple it's consists of 2 parts a dictionary and a math formula that can compress any value to a few symbols.

### Dictionary
The dictionary is a list of symbols that maps to numbers and it's fixed and can be
updated in future to add more symbols if needed.
Here is a example:
```
A: 1
B: 2
C: 3
D: 4
```
It basically maps the symbols to a numbers and then we can use these numbers to compress down the given big number to a small one and then decompress it back to the original number and map it back to the original symbols. This way a big string can be become as small number which can be represented in a few symbols.

### Math Formula
The math formula is a simple formula that can compress any number to a small number and then decompress it back to the original number. 
The compression formula is just simple a division by a configurable number and also
and the decompression formula is just a multiplication by the same number.

Here is a example let's say we have this input `ABCD` and using the dictionary we can convert it to `1234` then we can compress it to `1234/13 = 95` where 13 is the configurable number, and as you can see a 4 symbols string is now a 2 digit number which of course takes less space. Then we can decompress it back to the original number `95*13 = 1234` and then map it back to the original symbols `1234 -> ABCD`.

Of course this is a simple example and the tool implementing this will use a more
complex logic that includes multiple iterations and other stuff to make it more efficient and faster.

## Circuit Tool
The tool is a simple library that can compress any value to a few symbols and decompress it back to the original value using the `Circuit` algorithm.

### Installation
You can install the tool using npm:
```
npm install circuit
```

### Usage

Here is a simple example of how to use the tool:
```javascript
import circuit from 'circuit';

const compressed = circuit.compress('ABCD');
console.log(compressed); // 95

const decompressed = circuit.decompress(compressed);
console.log(decompressed); // ABCD
```
