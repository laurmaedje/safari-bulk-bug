(module
  (import "env" "memory" (memory 1 10 shared))
  (func $grow (param i32)
    local.get 0
    memory.grow
    drop
  )
  (func $fill (param i32) (param i32) (param i32)
    local.get 0
    local.get 1
    local.get 2
    memory.fill
  )
  (func $get (param i32) (result i32)
    local.get 0
    i32.load8_u
  )
  (export "grow" (func $grow))
  (export "fill" (func $fill))
  (export "get" (func $get))
)
