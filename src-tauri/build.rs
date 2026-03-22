fn main() {
    // Required for Tauri
    tauri_build::build();

    // Proto compilation is fully optional.
    // To enable gRPC mode:
    //   1. Place Sliver .proto files in src-tauri/proto/
    //   2. Add `tonic-build = "0.12"` to [build-dependencies] in Cargo.toml
    //   3. Uncomment the block below and rebuild

    /*
    let proto_files = [
        "proto/commonpb/common.proto",
        "proto/sliverpb/sliver.proto",
        "proto/clientpb/client.proto",
        "proto/rpcpb/services.proto",
    ];
    let protos_exist = proto_files.iter().all(|p| std::path::Path::new(p).exists());
    if protos_exist {
        tonic_build::configure()
            .build_server(false)
            .build_client(true)
            .out_dir("src/sliver/generated")
            .compile_protos(&proto_files, &["proto/"])
            .expect("Failed to compile Sliver proto files");
        for f in &proto_files {
            println!("cargo:rerun-if-changed={f}");
        }
    } else {
        println!("cargo:warning=No proto files — running in CLI bridge mode");
    }
    */

    println!("cargo:rerun-if-changed=build.rs");
}
