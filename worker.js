onmessage = async (event) => {
  const { i, memory } = event.data;
  const response = fetch("bug.wasm");
  const module = await WebAssembly.compileStreaming(response);
  const instance = await WebAssembly.instantiate(module, {
    env: { memory },
  });

  const page = 64 * 1024;
  const offset = page;

  if (i == 1) {
    // Step 1: Worker 1 grows the memory.
    instance.exports.grow(1);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    // Step 3: Worker 1 reads the value.
    const value = instance.exports.get(offset);
    console.log("Value is", value);
  } else {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const value = 42;
    const size = 1;
    // Step 2: Worker 2 performs a bulk op on the fresh page. This is the
    // part that crashes in recent Safari versions.
    instance.exports.fill(offset, value, size);
  }
};
