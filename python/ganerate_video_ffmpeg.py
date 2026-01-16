import sys
import subprocess
import tempfile
import os

def generate_video_ffmpeg(audio_path, image_paths, output_path):
    # Tạo file tạm cho FFmpeg concat script
    with tempfile.NamedTemporaryFile(mode="w", delete=False, suffix=".txt") as temp:
        image_count = len(image_paths)

        # Lấy độ dài audio
        result = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", audio_path],
            capture_output=True, text=True
        )
        duration = float(result.stdout.strip())
        duration_per_image = duration / image_count

        for img in image_paths:
            temp.write(f"file '{img}'\n")
            temp.write(f"duration {duration_per_image}\n")

        concat_file = temp.name

    # Lệnh FFmpeg
    cmd = [
        "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_file,
        "-i", audio_path, "-c:v", "libx264", "-c:a", "aac", "-shortest", output_path
    ]

    print("Running FFmpeg command:")
    print(" ".join(cmd))

    subprocess.run(cmd)

    # Xóa file tạm
    os.remove(concat_file)

if __name__ == "__main__":
    if len(sys.argv) < 4:
        print("Usage: generate_video_fast.py <audio_path> <image_paths_comma_sep> <output_path>")
        sys.exit(1)

        audio_path = sys.argv[1]
    image_paths = sys.argv[2].split(",")
    output_path = sys.argv[3]

    generate_video_ffmpeg(audio_path, image_paths, output_path)
