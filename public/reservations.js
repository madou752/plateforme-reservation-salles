const reservationForm = document.getElementById("reservation-form");
const reservationFormTitle = document.getElementById("reservation-form-title");
const reservationEditCancel = document.getElementById("reservation-edit-cancel");
const reservationMessage = document.getElementById("reservation-message");
const reservationList = document.getElementById("reservations");

const roomNames = new Map();
let editedReservationId = null;

async function callApi(path, options) {
  const response = await fetch(path, options);
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    throw new Error(result.error);
  }
  return result;
}

function showReservationError(error) {
  reservationMessage.textContent = error.message;
}

async function loadRoomOptions() {
  const rooms = await callApi("/api/rooms");
  rooms.forEach(function(room) {
    roomNames.set(room.id, room.name);
    reservationForm.elements.roomId.add(new Option(room.name, room.id));
  });
}

function createButton(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function createReservationItem(reservation) {
  const item = document.createElement("article");
  item.className = "reservation";
  item.append(
    reservation.title + " - " + roomNames.get(reservation.roomId) + " - " + reservation.date
      + " de " + reservation.start + " a " + reservation.end,
    createButton("Modifier", function() { startEditing(reservation); }),
    createButton("Annuler", function() {
      cancelReservation(reservation).catch(showReservationError);
    })
  );
  return item;
}

async function loadReservations() {
  const reservations = await callApi("/api/reservations");
  reservationList.replaceChildren(...reservations.map(createReservationItem));
}

function setEditedReservation(id) {
  editedReservationId = id;
  reservationFormTitle.textContent = id === null ? "Reserver une salle" : "Modifier la reservation";
  reservationEditCancel.hidden = id === null;
}

function startEditing(reservation) {
  for (const name of ["roomId", "title", "date", "start", "end", "contact"]) {
    reservationForm.elements[name].value = reservation[name];
  }
  setEditedReservation(reservation.id);
  reservationMessage.textContent = "";
  reservationForm.elements.title.focus();
}

async function cancelReservation(reservation) {
  if (!confirm("Annuler la reservation \"" + reservation.title + "\" ?")) {
    return;
  }
  await callApi("/api/reservations/" + reservation.id, { method: "DELETE" });
  if (editedReservationId === reservation.id) {
    reservationForm.reset();
  }
  reservationMessage.textContent = "Reservation annulee.";
  await loadReservations();
}

async function saveReservation() {
  const fields = Object.fromEntries(new FormData(reservationForm));
  const isEditing = editedReservationId !== null;
  await callApi(isEditing ? "/api/reservations/" + editedReservationId : "/api/reservations", {
    method: isEditing ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...fields, roomId: Number(fields.roomId) })
  });
  reservationForm.reset();
  reservationMessage.textContent = isEditing ? "Reservation modifiee." : "Reservation creee.";
  await loadReservations();
}

reservationForm.addEventListener("reset", function() {
  setEditedReservation(null);
  reservationMessage.textContent = "";
});

reservationForm.addEventListener("submit", async function(event) {
  event.preventDefault();
  const submitButton = reservationForm.querySelector("button[type=submit]");
  submitButton.disabled = true;
  try {
    await saveReservation();
  } catch (error) {
    showReservationError(error);
  } finally {
    submitButton.disabled = false;
  }
});

loadRoomOptions().then(loadReservations).catch(showReservationError);
