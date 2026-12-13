const availabilityForm = document.getElementById("availability-form");
const availabilityMessage = document.getElementById("availability-message");
const availabilityResults = document.getElementById("availability-results");

async function searchAvailableRooms() {
  const params = new URLSearchParams(new FormData(availabilityForm));
  const response = await fetch("/api/availability?" + params);
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error);
  }
  return result;
}

availabilityForm.addEventListener("submit", async function(event) {
  event.preventDefault();
  const button = availabilityForm.querySelector("button");
  button.disabled = true;
  availabilityResults.replaceChildren();
  availabilityMessage.textContent = "Recherche...";
  try {
    const rooms = await searchAvailableRooms();
    availabilityMessage.textContent = rooms.length === 0
      ? "Aucune salle disponible pour ces criteres."
      : "Salles disponibles : " + rooms.length;
    availabilityResults.replaceChildren(...rooms.map(createRoomCard));
  } catch (error) {
    availabilityMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
