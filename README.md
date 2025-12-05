# Safari Bulk Memory Bounds Checking Bug
This is a minimal reproduction for the bug tracked at https://bugs.webkit.org/show_bug.cgi?id=303387.

Start with this:
```bash
wat2wasm --enable-threads bug.wat
python serve.py
```

Then, open this in Safari (Technology Preview) and observe how it crashes (see console logs). This only happens in Safari versions since WebKit [`299880@main`](commits.webkit.org/299880@main), neither in earlier Safari versions nor in Chrome or Firefox.

## Impact
This bug affects **every application that uses multi-threaded WebAssembly with runtime-growable memory and bulk memory operations.** Since LLD [requires bulk memory operations to be enabled when atomics are](https://github.com/llvm/llvm-project/blob/e7f3226e4f70f502cbd60ca5e999a6680850a50e/lld/wasm/Writer.cpp#L636-L640), disabling bulk memory ops is typically not an option either.

If no action is taken, the bug will probably hit stable Safari very soon (alongside macOS 26.2).

## What happens?
The page starts two web workers that use the same shared WebAssembly memory. Worker 1 uses `memory.grow` to grow the WebAssembly memory by one page. Then, worker 2 uses `memory.fill` to place a value at the start of the second memory page. Finally, worker 1 reads the value using `i32.load8_u` and prints it.

In stable Safari, Chrome, and Firefox this works correctly. In Safari Technology Preview since [`299880@main`](commits.webkit.org/299880@main) this results in the following exception:

```
RuntimeError: Out of bounds memory access (evaluating 'instance.exports.fill(offset, value, size)')
```

From my investigation, the cause of this is that the commit linked above introduces a memory size cache (`m_cachedMemorySize`) into the `JSWebAssemblyInstance` class. This cache is per-instance and thus per worker and it appears that worker 2's memory size cache is not updated when worker 1 calls `memory.grow`.[^1] The cache is (currently) only used to accelerate bounds checking of bulk memory operations. This is what happens above: Worker 1's cache still thinks there is only one page, which is why it reports an out of bounds memory access.

[^1]: There is [some code to update the cache for instances](https://github.com/WebKit/WebKit/blob/12207bfdbbcda781e8d8fb62368044bdeca634b5/Source/JavaScriptCore/wasm/WasmMemory.cpp#L298-L302). I'm not sure why it's not working. Maybe the instance list is incomplete or the strong reference cannot be acquired. I also wonder whether the cache update there could trigger a race condition since the cached memory field is not atomic and there doesn't appear to be synchronization.
