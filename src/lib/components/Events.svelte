<script lang="ts">
  type Video = {
    title: string;
    image: string;
  };

  const tracks: Video[] = [
    { title: "Dil Ki Aag", image: "/images/videothumbnail-temp.png" },
    { title: "Dil Ki Aag", image: "/images/videothumbnail-temp.png" },
    { title: "Sukoon", image: "/images/videothumbnail-temp.png" },
    { title: "Sukoon", image: "/images/videothumbnail-temp.png" },
  ];
</script>

<div class="w-[1440px] h-screen flex justify-center items-center border-2 border-red-900">
  <!-- events cards -->
  <div class="w-full flex flex-row justify-center text-white p-6 mx-auto rounded-lg shadow-lg">
    <ul class="w-[78rem] flex justify-between items-center">
      {#each tracks as track, index (index)}
        <li class="w-[300px] h-[500px] items-center bg-gray-800 rounded-lg border border-gray-900">
          <img
            src={track.image}
            width="300"
            height="500"
            class="rounded-lg"
            alt={track.title}
          />
        </li>
      {/each}
    </ul>
  </div>
</div>
