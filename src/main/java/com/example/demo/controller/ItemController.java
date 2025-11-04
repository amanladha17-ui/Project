package com.example.demo.controller; // Or your correct package

import com.example.demo.dao.ItemDao;
import com.example.demo.model.Item;
import com.example.demo.service.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.net.MalformedURLException;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    @Autowired
    private ItemDao itemDao;

    @Autowired
    private FileStorageService fileStorageService;

    // *** NEW ENDPOINT ***
    @GetMapping("/{id}")
    public ResponseEntity<Item> getItemById(@PathVariable Long id) {
        return itemDao.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/lost")
    public List<Item> getLostItems() {
        return itemDao.findByItemType("LOST");
    }

    @GetMapping("/found")
    public List<Item> getFoundItems() {
        return itemDao.findByItemType("FOUND");
    }

    @GetMapping("/claimed")
    public List<Item> getClaimedItems() {
        return itemDao.findByItemStatus("Claimed");
    }

    @PostMapping
    public Item createItem(@RequestBody Item item) {
        item.setDateReported(LocalDate.now());
        return itemDao.save(item); 
    }

    // *** NEW ENDPOINT ***
    @PutMapping("/{id}")
    public ResponseEntity<Item> updateItem(@PathVariable Long id, @RequestBody Item itemDetails) {
        return itemDao.findById(id)
                .map(item -> {
                    item.setItemName(itemDetails.getItemName());
                    item.setCategory(itemDetails.getCategory());
                    item.setDescription(itemDetails.getDescription());
                    item.setLocation(itemDetails.getLocation());
                    item.setItemStatus(itemDetails.getItemStatus());
                    itemDao.update(item);
                    return ResponseEntity.ok(item);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // *** NEW ENDPOINT ***
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        return itemDao.findById(id)
                .map(item -> {
                    itemDao.deleteById(id);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/upload/{id}")
    public ResponseEntity<?> uploadImage(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        String filename = fileStorageService.save(file);
        itemDao.updateImagePath(id, filename); 
        return ResponseEntity.ok("Image uploaded successfully: " + filename);
    }

    @GetMapping("/images/{filename:.+}")
    public ResponseEntity<Resource> getImage(@PathVariable String filename) {
        Path filePath = fileStorageService.load(filename);
        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() || resource.isReadable()) {
                return ResponseEntity.ok()
                        .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                        .body(resource);
            } else {
                throw new RuntimeException("Could not read the file!");
            }
        } catch (MalformedURLException e) {
            throw new RuntimeException("Error: " + e.getMessage());
        }
    }

    @PutMapping("/claim/{id}")
    public ResponseEntity<Void> claimItem(@PathVariable Long id) {
        itemDao.claimItem(id);
        return ResponseEntity.ok().build();
    }
}