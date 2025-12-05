const memory = new WebAssembly.Memory({
  initial: 1,
  maximum: 10,
  shared: true,
});

for (let i = 1; i <= 2; i++) {
  const worker = new Worker("worker.js");
  worker.postMessage({ i, memory });
}
