import { db } from "./firebase.js";
import {
  collection,
  onSnapshot,
  deleteDoc,
  doc,
  addDoc,
  updateDoc,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const lista = document.getElementById("listaArtilheiros");

let jogadoresCache = [];

let modal = new bootstrap.Modal(document.getElementById("modalArtilheiro"));

// ===============================
// CARREGAR TIMES NO SELECT
// ===============================

async function carregarTimesNoSelect() {
  const select = document.getElementById("artilheiroTime");
  select.innerHTML = "";

  const snap = await getDocs(collection(db, "times"));

  snap.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = d.data().nome;
    opt.textContent = d.data().nome;
    select.appendChild(opt);
  });
}

// ===============================
// LISTA DE JOGADORES
// ===============================

onSnapshot(collection(db, "jogadores"), (snap) => {
  jogadoresCache = snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }));

  jogadoresCache.sort((a, b) => (b.gols || 0) - (a.gols || 0));

  render(jogadoresCache);
});

// ===============================
// RENDERIZAÇÃO
// ===============================

function render(listaDados) {
  lista.innerHTML = listaDados
    .map(
      (j, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${j.nome}</td>
        <td>${j.time}</td>
        <td>${j.gols || 0}</td>

        <td>
          <span class="badge bg-warning text-dark">
            ${j.cartoesAmarelos || 0}
          </span>
        </td>

        <td>
          <span class="badge bg-danger">
            ${j.cartoesVermelhos || 0}
          </span>
        </td>

        <td class="admin-only">
          <button
            class="btn btn-sm btn-warning"
            onclick="editar('${j.id}')"
          >✏️</button>

          <button
            class="btn btn-sm btn-danger"
            onclick="excluir('${j.id}')"
          >🗑️</button>
        </td>
      </tr>
    `,
    )
    .join("");

  if (window.isAdmin) atualizarAdminUI(true);
}

// ===============================
// FILTRAR ARTILHEIROS
// ===============================

window.filtrarArtilheiros = function () {
  const termo = document.getElementById("filtroArtilheiro").value.toLowerCase();

  const filtrados = termo
    ? jogadoresCache.filter(
        (j) =>
          j.nome.toLowerCase().includes(termo) ||
          j.time.toLowerCase().includes(termo),
      )
    : [...jogadoresCache];

  filtrados.sort((a, b) => (b.gols || 0) - (a.gols || 0));

  render(filtrados);
};

// ===============================
// NOVO JOGADOR
// ===============================

window.novoArtilheiro = async function () {
  document.getElementById("artilheiroId").value = "";
  document.getElementById("artilheiroNome").value = "";
  document.getElementById("artilheiroGols").value = 0;

  document.getElementById("artilheiroAmarelos").value = 0;
  document.getElementById("artilheiroVermelhos").value = 0;

  await carregarTimesNoSelect();

  modal.show();
};

// ===============================
// EDITAR JOGADOR
// ===============================

window.editar = function (id) {
  const j = jogadoresCache.find((x) => x.id === id);

  if (!j) return;

  document.getElementById("artilheiroId").value = id;
  document.getElementById("artilheiroNome").value = j.nome;
  document.getElementById("artilheiroGols").value = j.gols || 0;

  document.getElementById("artilheiroAmarelos").value = j.cartoesAmarelos || 0;

  document.getElementById("artilheiroVermelhos").value =
    j.cartoesVermelhos || 0;

  carregarTimesNoSelect().then(() => {
    document.getElementById("artilheiroTime").value = j.time;
  });

  modal.show();
};

// ===============================
// SALVAR JOGADOR
// ===============================

window.salvarArtilheiro = async function () {
  const id = document.getElementById("artilheiroId").value;

  const nome = document.getElementById("artilheiroNome").value.trim();

  const time = document.getElementById("artilheiroTime").value;

  const gols = Number(document.getElementById("artilheiroGols").value);

  const cartoesAmarelos = Number(
    document.getElementById("artilheiroAmarelos").value,
  );

  const cartoesVermelhos = Number(
    document.getElementById("artilheiroVermelhos").value,
  );

  if (!nome || !time) {
    return alert("Preencha tudo");
  }

  if (
    !Number.isInteger(gols) ||
    !Number.isInteger(cartoesAmarelos) ||
    !Number.isInteger(cartoesVermelhos) ||
    gols < 0 ||
    cartoesAmarelos < 0 ||
    cartoesVermelhos < 0
  ) {
    return alert("Informe quantidades inteiras e não negativas.");
  }

  const dados = {
    nome,
    time,
    gols,
    cartoesAmarelos,
    cartoesVermelhos,
  };

  if (id) {
    await updateDoc(doc(db, "jogadores", id), dados);
  } else {
    await addDoc(collection(db, "jogadores"), {
      ...dados,
      assistencias: 0,
    });
  }

  modal.hide();
};

// ===============================
// EXCLUIR JOGADOR
// ===============================

window.excluir = async function (id) {
  if (confirm("Excluir jogador?")) {
    await deleteDoc(doc(db, "jogadores", id));
  }
};
