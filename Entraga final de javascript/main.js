// =============================================
// YERBAS SP – main.js
// Lógica principal de la tienda
// =============================================

// --- Estado global ---
let carrito = [];
let productosCargados = [];

// --- Referencias al DOM ---
const grillaProductos   = document.getElementById("grilla-productos");
const carritoDrawer     = document.getElementById("carritoDrawer");
const carritoItemsEl    = document.getElementById("carritoItems");
const carritoTotalEl    = document.getElementById("carritoTotal");
const carritoBadge      = document.getElementById("carritoBadge");
const overlay           = document.getElementById("overlay");
const btnAbrirCarrito   = document.getElementById("btnAbrirCarrito");
const btnCerrarCarrito  = document.getElementById("btnCerrarCarrito");
const btnFinalizar      = document.getElementById("btnFinalizar");
const btnVaciar         = document.getElementById("btnVaciar");

// =============================================
// FETCH: Cargar productos desde el JSON
// =============================================
const cargarProductos = async () => {
  try {
    const respuesta = await fetch("productos.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar el archivo de productos.");
    const productos = await respuesta.json();
    productosCargados = productos;
    renderizarProductos(productos);
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Error al cargar productos",
      text: error.message,
      confirmButtonColor: "#c8a45a",
      background: "#faf3e0",
      color: "#2a1505",
    });
  }
};

// =============================================
// RENDER: Mostrar tarjetas de productos
// =============================================
const renderizarProductos = (productos) => {
  grillaProductos.innerHTML = "";

  if (productos.length === 0) {
    grillaProductos.innerHTML = `
      <p style="grid-column:1/-1; text-align:center; color:#8b5e3c; padding:60px; font-style:italic;">
        No hay productos en esta categoría.
      </p>`;
    return;
  }

  // map genera el array de elementos; forEach los inserta en el DOM
  productos
    .map((producto) => crearTarjeta(producto))
    .forEach((tarjeta) => grillaProductos.appendChild(tarjeta));
};

// Crea el elemento HTML de una tarjeta
const crearTarjeta = (producto) => {
  const card = document.createElement("div");
  card.classList.add("card-producto");

  const sinStock = producto.stock === 0;

  card.innerHTML = `
    <div class="card-imagen">
      <span class="card-badge">${producto.categoria}</span>
      <img 
        src="${producto.imagen}" 
        alt="${producto.nombre}"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='block';"
      />
      <span class="card-imagen-fallback" style="display:none;">🧉</span>
    </div>
    <div class="card-body">
      <h3 class="card-nombre">${producto.nombre}</h3>
      <p class="card-desc">${producto.descripcion}</p>
      <div class="card-meta">
        <span class="card-peso">📦 ${producto.peso}</span>
        <span class="card-stock ${sinStock ? "sin-stock" : ""}">
          ${sinStock ? "Sin stock" : `Stock: ${producto.stock}`}
        </span>
      </div>
    </div>
    <div class="card-footer">
      <span class="card-precio">$${producto.precio.toLocaleString("es-AR")}</span>
      <button 
        class="btn-agregar" 
        data-id="${producto.id}"
        ${sinStock ? "disabled" : ""}
      >
        ${sinStock ? "Agotado" : "+ Agregar"}
      </button>
    </div>
  `;

  // Evento del botón "Agregar al carrito"
  card.querySelector(".btn-agregar").addEventListener("click", () => agregarAlCarrito(producto));

  return card;
};

// =============================================
// CARRITO: Agregar producto
// =============================================
const agregarAlCarrito = (producto) => {
  const itemExistente = carrito.find((item) => item.id === producto.id);

  if (itemExistente) {
    if (itemExistente.cantidad >= producto.stock) {
      Swal.fire({
        icon: "warning",
        title: "Stock insuficiente",
        text: `Solo hay ${producto.stock} unidades disponibles.`,
        confirmButtonColor: "#c8a45a",
        background: "#faf3e0",
        color: "#2a1505",
        timer: 2500,
        timerProgressBar: true,
      });
      return;
    }
    itemExistente.cantidad++;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }

  // Toast de SweetAlert2 (reemplaza alert nativo)
  const Toast = Swal.mixin({
    toast: true,
    position: "bottom-end",
    showConfirmButton: false,
    timer: 2000,
    timerProgressBar: true,
    background: "#3d1f0d",
    color: "#e2c07a",
    iconColor: "#c8a45a",
  });
  Toast.fire({ icon: "success", title: `"${producto.nombre}" agregado` });

  actualizarCarrito();
};

// =============================================
// CARRITO: Cambiar cantidad / eliminar
// =============================================
const cambiarCantidad = (id, delta) => {
  const item = carrito.find((p) => p.id === id);
  if (!item) return;

  item.cantidad += delta;

  if (item.cantidad <= 0) {
    eliminarDelCarrito(id);
    return;
  }
  actualizarCarrito();
};

const eliminarDelCarrito = (id) => {
  carrito = carrito.filter((item) => item.id !== id);
  actualizarCarrito();
};

// =============================================
// CARRITO: Vaciar con confirmación SweetAlert2
// =============================================
const vaciarCarrito = () => {
  Swal.fire({
    title: "¿Vaciar el carrito?",
    text: "Se eliminarán todos los productos seleccionados.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#c8a45a",
    cancelButtonColor: "#3d1f0d",
    confirmButtonText: "Sí, vaciar",
    cancelButtonText: "Cancelar",
    background: "#faf3e0",
    color: "#2a1505",
  }).then((resultado) => {
    if (resultado.isConfirmed) {
      carrito = [];
      actualizarCarrito();
    }
  });
};

// =============================================
// CARRITO: Finalizar compra
// =============================================
const finalizarCompra = () => {
  if (carrito.length === 0) {
    Swal.fire({
      icon: "info",
      title: "Carrito vacío",
      text: "Agregá productos antes de finalizar la compra.",
      confirmButtonColor: "#c8a45a",
      background: "#faf3e0",
      color: "#2a1505",
    });
    return;
  }

  // Construir resumen con reduce y map
  const resumen = carrito
    .map((item) => `• ${item.nombre} (x${item.cantidad}) — $${(item.precio * item.cantidad).toLocaleString("es-AR")}`)
    .join("\n");

  const total = calcularTotal();

  Swal.fire({
    icon: "success",
    title: "¡Pedido recibido! 🧉",
    html: `
      <p style="margin-bottom:14px; font-family:'Lora',serif;">
        Gracias por tu compra en <strong>Yerbas SP</strong>.<br/>
        En breve nos contactamos para coordinar el envío.
      </p>
      <pre style="
        text-align:left;
        background:#faf3e0;
        border:1px solid #ede0c4;
        padding:14px;
        border-radius:8px;
        font-size:0.82rem;
        line-height:1.7;
        font-family:'Lora',serif;
        color:#2a1505;
        overflow-x:auto;
      ">${resumen}</pre>
      <p style="margin-top:16px; font-family:'Cinzel',serif; font-size:1.15rem; color:#3d1f0d;">
        Total: $${total.toLocaleString("es-AR")}
      </p>
    `,
    confirmButtonColor: "#c8a45a",
    confirmButtonText: "¡Perfecto!",
    background: "#faf3e0",
    color: "#2a1505",
  }).then(() => {
    carrito = [];
    actualizarCarrito();
    cerrarCarrito();
  });
};

// =============================================
// CARRITO: Actualizar vista completa
// =============================================
const actualizarCarrito = () => {
  renderizarItemsCarrito();
  actualizarBadge();
  actualizarTotal();
};

const renderizarItemsCarrito = () => {
  carritoItemsEl.innerHTML = "";

  if (carrito.length === 0) {
    carritoItemsEl.innerHTML = `
      <div class="carrito-vacio">
        <p>🧉</p>
        <p>Tu carrito está vacío.<br/>¡Agregá tus yerbas favoritas!</p>
      </div>`;
    return;
  }

  carrito.forEach((item) => {
    const div = document.createElement("div");
    div.classList.add("carrito-item");
    div.innerHTML = `
      <img class="item-img" src="${item.imagen}" alt="${item.nombre}"
        onerror="this.src=''; this.style.fontSize='2rem'; this.style.textContent='🧉';"
      />
      <div class="item-info">
        <p class="item-nombre">${item.nombre}</p>
        <p class="item-peso">${item.peso}</p>
        <div class="item-controles">
          <button class="btn-cantidad" data-delta="-1">−</button>
          <span class="item-cantidad">${item.cantidad}</span>
          <button class="btn-cantidad" data-delta="1">+</button>
        </div>
      </div>
      <div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
        <span class="item-precio">$${(item.precio * item.cantidad).toLocaleString("es-AR")}</span>
        <button class="btn-eliminar" title="Eliminar">🗑️</button>
      </div>
    `;

    // Botones cantidad (+/−)
    div.querySelectorAll(".btn-cantidad").forEach((btn) => {
      btn.addEventListener("click", () => cambiarCantidad(item.id, parseInt(btn.dataset.delta)));
    });

    // Botón eliminar
    div.querySelector(".btn-eliminar").addEventListener("click", () => eliminarDelCarrito(item.id));

    carritoItemsEl.appendChild(div);
  });
};

// Calcula total usando reduce
const calcularTotal = () =>
  carrito.reduce((acum, item) => acum + item.precio * item.cantidad, 0);

const actualizarTotal = () => {
  carritoTotalEl.textContent = `$${calcularTotal().toLocaleString("es-AR")}`;
};

const actualizarBadge = () => {
  const totalItems = carrito.reduce((acum, item) => acum + item.cantidad, 0);
  carritoBadge.textContent = totalItems;
};

// =============================================
// CARRITO: Abrir / Cerrar
// =============================================
const abrirCarrito  = () => { carritoDrawer.classList.add("abierto");    overlay.classList.add("activo"); };
const cerrarCarrito = () => { carritoDrawer.classList.remove("abierto"); overlay.classList.remove("activo"); };

// =============================================
// FILTROS: Por categoría
// =============================================
const filtrarPorCategoria = (categoria) => {
  // Actualizar botón activo
  document.querySelectorAll(".btn-filtro").forEach((btn) => {
    btn.classList.toggle("activo", btn.dataset.categoria === categoria);
  });

  // filter del array de productos
  const filtrados =
    categoria === "todos"
      ? productosCargados
      : productosCargados.filter((p) => p.categoria === categoria);

  renderizarProductos(filtrados);
};

// =============================================
// EVENTOS
// =============================================
btnAbrirCarrito.addEventListener("click", abrirCarrito);
btnCerrarCarrito.addEventListener("click", cerrarCarrito);
overlay.addEventListener("click", cerrarCarrito);
btnFinalizar.addEventListener("click", finalizarCompra);
btnVaciar.addEventListener("click", vaciarCarrito);

document.querySelectorAll(".btn-filtro").forEach((btn) => {
  btn.addEventListener("click", () => filtrarPorCategoria(btn.dataset.categoria));
});

// =============================================
// INIT
// =============================================
cargarProductos();
